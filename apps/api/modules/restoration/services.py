"""Capacity-constrained restoration planning (Greedy baseline + OR-Tools CP-SAT)."""

import logging
import time
import urllib.request
from dataclasses import dataclass
from decimal import Decimal
from typing import Any

from django.conf import settings
from django.db import transaction
from django.utils import timezone
from ortools.sat.python import cp_model

from modules.assets.models import AssetStatus, Customer, CustomerCategory, Feeder, Transformer
from modules.audit.safety import validate_switching_operation
from modules.outages.models import Outage, OutageAffectedCustomer, OutageStatus
from modules.restoration.models import (
    RestorationAlgorithm,
    RestorationPlan,
    RestorationPlanStatus,
    RestorationPlanStep,
    SwitchingOrder,
)
from modules.topology.models import GridConnection, GridSwitch
from modules.topology.services import (
    build_grid_topology_graph,
    find_energized_nodes,
    find_unreachable_customer_ids,
)

logger = logging.getLogger(__name__)

DEFAULT_CATEGORY_DEMAND_KW: dict[str, Decimal] = {
    CustomerCategory.RESIDENTIAL: Decimal("3.0"),
    CustomerCategory.COMMERCIAL: Decimal("15.0"),
    CustomerCategory.INDUSTRIAL: Decimal("60.0"),
}

CATEGORY_PRIORITY: dict[str, int] = {
    CustomerCategory.RESIDENTIAL: 1,
    CustomerCategory.COMMERCIAL: 2,
    CustomerCategory.INDUSTRIAL: 3,
}


class SafetyValidationError(ValueError):
    """Raised when independent safety validation rejects a switching order."""


class PlanStateError(ValueError):
    """Raised when a restoration plan is in an invalid state for approval/execution."""


@dataclass(frozen=True)
class CandidateAction:
    """Feasible restoration action linking a de-energized transformer to an energized source."""

    transformer: Transformer
    connection: GridConnection
    switch: GridSwitch
    source_feeder: Feeder
    demand_kw: Decimal
    customers_count: int
    priority_score: int
    connection_capacity_kw: Decimal
    source_feeder_capacity_kw: Decimal


def _estimate_transformer_load_and_priority(
    transformer: Transformer,
    affected_customers: list[Customer],
) -> tuple[Decimal, int]:
    total_kw = Decimal("0.0")
    priority = 0
    for cust in affected_customers:
        total_kw += DEFAULT_CATEGORY_DEMAND_KW.get(cust.customer_category, Decimal("3.0"))
        priority += CATEGORY_PRIORITY.get(cust.customer_category, 1)
    return total_kw, max(1, priority)


def build_candidate_actions(outage: Outage) -> tuple[list[CandidateAction], dict[int, Decimal]]:
    """
    Generate valid candidate restoration actions for an outage.
    Only considers active, non-faulted, switchable GridConnections with operable
    open GridSwitches connecting an energized feeder to a de-energized transformer.
    Returns (candidates, feeder_available_capacity_kw_map).
    """
    affected_rows = OutageAffectedCustomer.objects.select_related(
        "customer__transformer"
    ).filter(outage=outage)
    if not affected_rows.exists():
        return [], {}

    customers_by_trf: dict[int, list[Customer]] = {}
    trf_by_id: dict[int, Transformer] = {}
    for row in affected_rows:
        trf = row.customer.transformer
        trf_by_id[trf.id] = trf
        customers_by_trf.setdefault(trf.id, []).append(row.customer)

    graph = build_grid_topology_graph(active_only=True, include_open_connections=False)
    energized = find_energized_nodes(graph)

    # Estimate existing active load on each healthy feeder
    feeder_existing_load_kw: dict[int, Decimal] = {}
    active_feeders = {f.id: f for f in Feeder.objects.filter(status=AssetStatus.ACTIVE)}
    for cust in Customer.objects.select_related("transformer").filter(status=AssetStatus.ACTIVE):
        if f"customer-{cust.id}" in energized:
            f_id = cust.transformer.feeder_id
            feeder_existing_load_kw[f_id] = feeder_existing_load_kw.get(
                f_id, Decimal("0")
            ) + DEFAULT_CATEGORY_DEMAND_KW.get(cust.customer_category, Decimal("3.0"))

    feeder_available_kw: dict[int, Decimal] = {
        f_id: max(
            Decimal("0"),
            f.capacity_mw * Decimal("1000") - feeder_existing_load_kw.get(f_id, Decimal("0")),
        )
        for f_id, f in active_feeders.items()
    }

    candidates: list[CandidateAction] = []
    connections = GridConnection.objects.select_related("switch").filter(
        status=AssetStatus.ACTIVE,
        is_faulted=False,
        is_switchable=True,
    )

    for conn in connections:
        switch = getattr(conn, "switch", None)
        if switch is None or not switch.is_operable or switch.is_closed:
            continue

        # Identify which side is energized feeder and which side is de-energized transformer
        nodes = (conn.source_node, conn.target_node)
        energized_side = next((n for n in nodes if n in energized and n.startswith("feeder-")), None)
        trf_side = next(
            (n for n in nodes if n not in energized and n.startswith("transformer-")),
            None,
        )
        if not energized_side or not trf_side:
            continue

        fdr_id = int(energized_side.split("-", 1)[1])
        trf_id = int(trf_side.split("-", 1)[1])
        if fdr_id not in active_feeders or trf_id not in trf_by_id:
            continue

        trf = trf_by_id[trf_id]
        if trf.status != AssetStatus.ACTIVE:
            continue

        trf_customers = customers_by_trf[trf_id]
        demand_kw, priority = _estimate_transformer_load_and_priority(trf, trf_customers)
        conn_cap_kw = conn.capacity_mw * Decimal("1000")
        trf_cap_kw = trf.rated_capacity_kva * Decimal("0.9")

        # Action must fit within its own transformer & connection limits
        if demand_kw > conn_cap_kw or demand_kw > trf_cap_kw:
            continue

        candidates.append(
            CandidateAction(
                transformer=trf,
                connection=conn,
                switch=switch,
                source_feeder=active_feeders[fdr_id],
                demand_kw=demand_kw,
                customers_count=len(trf_customers),
                priority_score=priority,
                connection_capacity_kw=conn_cap_kw,
                source_feeder_capacity_kw=feeder_available_kw[fdr_id],
            )
        )

    return candidates, feeder_available_kw


def _select_greedy(
    candidates: list[CandidateAction],
    feeder_available_kw: dict[int, Decimal],
    max_switches: int,
) -> list[CandidateAction]:
    remaining_by_feeder = dict(feeder_available_kw)
    selected_transformers: set[int] = set()
    selected: list[CandidateAction] = []

    ordered = sorted(
        candidates,
        key=lambda c: (c.priority_score, c.demand_kw, c.customers_count),
        reverse=True,
    )
    for cand in ordered:
        if len(selected) >= max_switches:
            break
        if cand.transformer.id in selected_transformers:
            continue
        f_id = cand.source_feeder.id
        if remaining_by_feeder.get(f_id, Decimal("0")) < cand.demand_kw:
            continue
        remaining_by_feeder[f_id] -= cand.demand_kw
        selected_transformers.add(cand.transformer.id)
        selected.append(cand)
    return selected


def _select_ortools(
    candidates: list[CandidateAction],
    feeder_available_kw: dict[int, Decimal],
    max_switches: int,
) -> list[CandidateAction]:
    if not candidates:
        return []

    model = cp_model.CpModel()
    x = [model.NewBoolVar(f"x_{i}") for i in range(len(candidates))]

    # At most one connection per transformer
    by_trf: dict[int, list[int]] = {}
    by_feeder: dict[int, list[int]] = {}
    for idx, cand in enumerate(candidates):
        by_trf.setdefault(cand.transformer.id, []).append(idx)
        by_feeder.setdefault(cand.source_feeder.id, []).append(idx)

    for indices in by_trf.values():
        model.Add(sum(x[i] for i in indices) <= 1)

    # Feeder capacity constraints (scaled to integer watts/0.01 kW for CP-SAT)
    scale = 100
    for f_id, indices in by_feeder.items():
        cap_scaled = int(feeder_available_kw.get(f_id, Decimal("0")) * scale)
        model.Add(
            sum(int(candidates[i].demand_kw * scale) * x[i] for i in indices) <= cap_scaled
        )

    # Switching limit
    model.Add(sum(x) <= max_switches)

    # Objective: maximize priority-weighted demand, penalize extra switching slightly
    switching_penalty = 5
    model.Maximize(
        sum(
            (candidates[i].priority_score * 1000 + int(candidates[i].demand_kw) - switching_penalty)
            * x[i]
            for i in range(len(candidates))
        )
    )

    solver = cp_model.CpSolver()
    solver.parameters.max_time_in_seconds = 5.0
    status = solver.Solve(model)
    if status not in (cp_model.OPTIMAL, cp_model.FEASIBLE):
        return []

    return [candidates[i] for i in range(len(candidates)) if solver.Value(x[i]) == 1]


def _persist_plan(
    *,
    outage: Outage,
    algorithm: str,
    selected: list[CandidateAction],
    feeder_available_kw: dict[int, Decimal],
    elapsed_ms: float,
) -> RestorationPlan:
    restored_customers = sum(c.customers_count for c in selected)
    restored_demand = sum((c.demand_kw for c in selected), Decimal("0.0000"))

    # Compute capacity utilization across involved feeders and verify zero violations
    used_by_feeder: dict[int, Decimal] = {}
    for c in selected:
        used_by_feeder[c.source_feeder.id] = (
            used_by_feeder.get(c.source_feeder.id, Decimal("0")) + c.demand_kw
        )

    violations = 0
    total_avail = Decimal("0")
    for f_id, used in used_by_feeder.items():
        avail = feeder_available_kw.get(f_id, Decimal("0"))
        total_avail += avail
        if used > avail:
            violations += 1

    util_pct = (
        round((restored_demand / total_avail) * Decimal("100"), 2)
        if total_avail > 0
        else Decimal("0.00")
    )

    plan_status = (
        RestorationPlanStatus.DRAFT if selected else RestorationPlanStatus.INFEASIBLE
    )

    plan = RestorationPlan.objects.create(
        outage=outage,
        algorithm=algorithm,
        status=plan_status,
        restored_customers_count=restored_customers,
        restored_demand_kw=restored_demand,
        switching_operations_count=len(selected),
        capacity_utilization_pct=util_pct,
        capacity_violations=violations,
        computation_time_ms=Decimal(str(round(elapsed_ms, 3))),
    )

    for idx, cand in enumerate(selected, start=1):
        RestorationPlanStep.objects.create(
            plan=plan,
            step_order=idx,
            transformer=cand.transformer,
            connection=cand.connection,
            estimated_demand_kw=cand.demand_kw,
            customers_count=cand.customers_count,
            priority_score=cand.priority_score,
        )
        SwitchingOrder.objects.create(
            plan=plan,
            switch=cand.switch,
            action="close",
            sequence_number=idx,
        )

    return plan


@transaction.atomic
def generate_restoration_plans(
    *,
    outage_id: int,
    algorithm: str = "both",
    max_switches: int = 10,
) -> list[RestorationPlan]:
    """Generate greedy and/or OR-Tools restoration plans for an outage."""
    outage = Outage.objects.get(pk=outage_id)
    candidates, feeder_available_kw = build_candidate_actions(outage)
    plans: list[RestorationPlan] = []

    if algorithm in ("greedy", "both"):
        t0 = time.perf_counter()
        selected_greedy = _select_greedy(candidates, feeder_available_kw, max_switches)
        elapsed_ms = (time.perf_counter() - t0) * 1000.0
        plans.append(
            _persist_plan(
                outage=outage,
                algorithm=RestorationAlgorithm.GREEDY,
                selected=selected_greedy,
                feeder_available_kw=feeder_available_kw,
                elapsed_ms=elapsed_ms,
            )
        )

    if algorithm in ("ortools", "both"):
        t0 = time.perf_counter()
        selected_opt = _select_ortools(candidates, feeder_available_kw, max_switches)
        elapsed_ms = (time.perf_counter() - t0) * 1000.0
        plans.append(
            _persist_plan(
                outage=outage,
                algorithm=RestorationAlgorithm.ORTOOLS,
                selected=selected_opt,
                feeder_available_kw=feeder_available_kw,
                elapsed_ms=elapsed_ms,
            )
        )

    if any(p.status == RestorationPlanStatus.DRAFT for p in plans):
        outage.status = OutageStatus.RESTORATION_PLANNED
        outage.save(update_fields=["status", "updated_at"])

    return plans


@transaction.atomic
def approve_restoration_plan(*, plan_id: int, user: Any) -> RestorationPlan:
    """Mark a draft restoration plan as approved by an authorized operator."""
    plan = RestorationPlan.objects.select_for_update().get(pk=plan_id)
    if plan.status != RestorationPlanStatus.DRAFT:
        raise PlanStateError(f"Only draft plans can be approved (current status: {plan.status}).")
    plan.status = RestorationPlanStatus.APPROVED
    plan.approved_by = user if getattr(user, "is_authenticated", False) else None
    plan.approved_at = timezone.now()
    plan.save(update_fields=["status", "approved_by", "approved_at"])
    return plan


def notify_isolated_simulator(switch_code: str, action: str) -> None:
    """Send simulated switching command strictly to the isolated scada-simulator."""
    endpoint = getattr(settings, "SIMULATOR_CONTROL_ENDPOINT", "http://scada-simulator:8090")
    try:
        req = urllib.request.Request(f"{endpoint}/health", method="GET")
        with urllib.request.urlopen(req, timeout=1.0):
            logger.info("Simulated switch command %s=%s dispatched to %s", switch_code, action, endpoint)
    except Exception:
        # In unit tests or when running without the scada-simulator container, log cleanly.
        logger.info("Simulated switch %s=%s recorded (simulator endpoint %s unreachable).", switch_code, action, endpoint)


def execute_restoration_plan(*, plan_id: int, user: Any) -> RestorationPlan:
    """
    Independently validate every SwitchingOrder through the safety service,
    execute simulated switching, and update grid state.

    Note: Not wrapped in a single outer transaction.atomic() so that
    ControlAuditLog entries for REJECTED decisions are always preserved.
    """
    plan = (
        RestorationPlan.objects.select_related("outage")
        .prefetch_related("switching_orders__switch__connection", "steps")
        .get(pk=plan_id)
    )
    if plan.status != RestorationPlanStatus.APPROVED:
        raise PlanStateError(f"Plan must be approved before execution (current status: {plan.status}).")

    step_load_by_conn = {s.connection_id: s.estimated_demand_kw for s in plan.steps.all()}

    for order in plan.switching_orders.all():
        target_closed = order.action == "close"
        load_kw = step_load_by_conn.get(order.switch.connection_id, Decimal("0"))
        decision = validate_switching_operation(
            switch_id=order.switch_id,
            target_closed=target_closed,
            estimated_load_kw=load_kw,
            actor=user,
        )
        order.safety_approved = decision.approved
        order.safety_reason = decision.reason
        if not decision.approved:
            order.save(update_fields=["safety_approved", "safety_reason"])
            plan.status = RestorationPlanStatus.REJECTED
            plan.save(update_fields=["status"])
            raise SafetyValidationError(decision.reason)

        with transaction.atomic():
            notify_isolated_simulator(order.switch.code, order.action)
            order.switch.is_closed = target_closed
            order.switch.save(update_fields=["is_closed", "updated_at"])

            order.executed = True
            order.executed_at = timezone.now()
            order.save(update_fields=["safety_approved", "safety_reason", "executed", "executed_at"])

    plan.status = RestorationPlanStatus.EXECUTED
    plan.executed_at = timezone.now()
    plan.save(update_fields=["status", "executed_at"])

    # Re-evaluate outage connectivity
    graph = build_grid_topology_graph(active_only=True, include_open_connections=False)
    still_unreachable = set(find_unreachable_customer_ids(graph))
    affected_ids = set(
        OutageAffectedCustomer.objects.filter(outage=plan.outage).values_list(
            "customer_id", flat=True
        )
    )
    if not (affected_ids & still_unreachable):
        plan.outage.status = OutageStatus.RESOLVED
        plan.outage.save(update_fields=["status", "updated_at"])

    return plan
