"""
Independent Safety Validation Service for simulated grid control operations.

This service validates every proposed switching or DER operation independently
of the restoration or dispatch planners and logs every decision to ControlAuditLog.
No real electrical control is permitted.
"""

from dataclasses import dataclass
from datetime import datetime
from decimal import Decimal
from typing import Any

from django.conf import settings
from django.utils import timezone

from modules.assets.models import AssetStatus
from modules.audit.models import ControlAuditLog, ControlOperationType, SafetyDecisionStatus
from modules.topology.models import GridSwitch
from modules.topology.services import build_grid_topology_graph, find_energized_nodes


@dataclass(frozen=True)
class SafetyDecision:
    """Result returned by the independent safety validator."""

    approved: bool
    reason: str
    operation: dict[str, Any]
    timestamp: datetime


def _record_decision(
    *,
    operation_type: str,
    target_reference: str,
    operation: dict[str, Any],
    approved: bool,
    reason: str,
    actor: Any = None,
) -> SafetyDecision:
    ControlAuditLog.objects.create(
        operation_type=operation_type,
        target_reference=target_reference,
        proposed_payload=operation,
        decision=SafetyDecisionStatus.APPROVED if approved else SafetyDecisionStatus.REJECTED,
        reason=reason,
        actor=actor if getattr(actor, "is_authenticated", False) else None,
    )
    return SafetyDecision(
        approved=approved,
        reason=reason,
        operation=operation,
        timestamp=timezone.now(),
    )


def validate_switching_operation(
    *,
    switch_id: int,
    target_closed: bool,
    estimated_load_kw: Decimal = Decimal("0"),
    actor: Any = None,
) -> SafetyDecision:
    """
    Independently verify a proposed GridSwitch operation before simulated execution.
    """
    operation = {
        "switch_id": switch_id,
        "action": "close" if target_closed else "open",
        "estimated_load_kw": str(estimated_load_kw),
    }

    if getattr(settings, "SIMULATION_MODE", "simulated") != "simulated":
        return _record_decision(
            operation_type=ControlOperationType.SWITCHING,
            target_reference=f"switch:{switch_id}",
            operation=operation,
            approved=False,
            reason="SIMULATION_MODE must be 'simulated'; real control is prohibited.",
            actor=actor,
        )

    try:
        switch = GridSwitch.objects.select_related("connection").get(pk=switch_id)
    except GridSwitch.DoesNotExist:
        return _record_decision(
            operation_type=ControlOperationType.SWITCHING,
            target_reference=f"switch:{switch_id}",
            operation=operation,
            approved=False,
            reason=f"Switch {switch_id} does not exist.",
            actor=actor,
        )

    conn = switch.connection
    target_ref = f"{switch.code} ({conn.code})"

    if not switch.is_operable:
        return _record_decision(
            operation_type=ControlOperationType.SWITCHING,
            target_reference=target_ref,
            operation=operation,
            approved=False,
            reason=f"Switch {switch.code} is marked inoperable.",
            actor=actor,
        )

    if switch.is_closed == target_closed:
        state_str = "closed" if target_closed else "open"
        return _record_decision(
            operation_type=ControlOperationType.SWITCHING,
            target_reference=target_ref,
            operation=operation,
            approved=False,
            reason=f"Switch {switch.code} is already {state_str}.",
            actor=actor,
        )

    if not conn.is_switchable or conn.status != AssetStatus.ACTIVE:
        return _record_decision(
            operation_type=ControlOperationType.SWITCHING,
            target_reference=target_ref,
            operation=operation,
            approved=False,
            reason=f"Connection {conn.code} is not switchable or is {conn.status}.",
            actor=actor,
        )

    if conn.is_faulted:
        return _record_decision(
            operation_type=ControlOperationType.SWITCHING,
            target_reference=target_ref,
            operation=operation,
            approved=False,
            reason=f"Safety block: connection {conn.code} is faulted and cannot be energized.",
            actor=actor,
        )

    capacity_kw = conn.capacity_mw * Decimal("1000")
    if estimated_load_kw > capacity_kw:
        return _record_decision(
            operation_type=ControlOperationType.SWITCHING,
            target_reference=target_ref,
            operation=operation,
            approved=False,
            reason=(
                f"Capacity violation: load {estimated_load_kw} kW exceeds "
                f"connection {conn.code} limit {capacity_kw} kW."
            ),
            actor=actor,
        )

    if target_closed:
        graph = build_grid_topology_graph(active_only=True, include_open_connections=False)
        if not graph.has_node(conn.source_node) or not graph.has_node(conn.target_node):
            return _record_decision(
                operation_type=ControlOperationType.SWITCHING,
                target_reference=target_ref,
                operation=operation,
                approved=False,
                reason="One or both endpoints of the connection are inactive or missing.",
                actor=actor,
            )
        energized = find_energized_nodes(graph)
        if conn.source_node not in energized and conn.target_node not in energized:
            return _record_decision(
                operation_type=ControlOperationType.SWITCHING,
                target_reference=target_ref,
                operation=operation,
                approved=False,
                reason="Neither endpoint has an energized path to an active substation.",
                actor=actor,
            )

    return _record_decision(
        operation_type=ControlOperationType.SWITCHING,
        target_reference=target_ref,
        operation=operation,
        approved=True,
        reason="All switching safety, connectivity, and capacity checks passed.",
        actor=actor,
    )


def validate_der_dispatch(
    *,
    der_unit_id: int,
    dispatch_type: str,
    requested_power_kw: Decimal,
    duration_hours: Decimal,
    actor: Any = None,
) -> SafetyDecision:
    """
    Independently verify a proposed simulated DER dispatch (solar generation,
    battery charge, or battery discharge) and record the decision in ControlAuditLog.
    """
    from modules.der.models import DERDispatchType, DERUnit, DERUnitType

    operation = {
        "der_unit_id": der_unit_id,
        "dispatch_type": dispatch_type,
        "requested_power_kw": str(requested_power_kw),
        "duration_hours": str(duration_hours),
    }

    if getattr(settings, "SIMULATION_MODE", "simulated") != "simulated":
        return _record_decision(
            operation_type=ControlOperationType.DER_DISPATCH,
            target_reference=f"der:{der_unit_id}",
            operation=operation,
            approved=False,
            reason="SIMULATION_MODE must be 'simulated'; real control is prohibited.",
            actor=actor,
        )

    try:
        unit = DERUnit.objects.get(pk=der_unit_id)
    except DERUnit.DoesNotExist:
        return _record_decision(
            operation_type=ControlOperationType.DER_DISPATCH,
            target_reference=f"der:{der_unit_id}",
            operation=operation,
            approved=False,
            reason=f"DER unit {der_unit_id} does not exist.",
            actor=actor,
        )

    target_ref = f"{unit.name} ({unit.unit_type})"

    if unit.status != AssetStatus.ACTIVE:
        return _record_decision(
            operation_type=ControlOperationType.DER_DISPATCH,
            target_reference=target_ref,
            operation=operation,
            approved=False,
            reason=f"DER unit {unit.name} is {unit.status} and unavailable for dispatch.",
            actor=actor,
        )

    if requested_power_kw <= Decimal("0") or duration_hours <= Decimal("0"):
        return _record_decision(
            operation_type=ControlOperationType.DER_DISPATCH,
            target_reference=target_ref,
            operation=operation,
            approved=False,
            reason="Requested power and duration must be positive.",
            actor=actor,
        )

    if requested_power_kw > unit.rated_power_kw:
        return _record_decision(
            operation_type=ControlOperationType.DER_DISPATCH,
            target_reference=target_ref,
            operation=operation,
            approved=False,
            reason=(
                f"Power limit violation: requested {requested_power_kw} kW exceeds "
                f"rated power {unit.rated_power_kw} kW."
            ),
            actor=actor,
        )

    if unit.unit_type == DERUnitType.SOLAR:
        if dispatch_type != DERDispatchType.SOLAR_GENERATION:
            return _record_decision(
                operation_type=ControlOperationType.DER_DISPATCH,
                target_reference=target_ref,
                operation=operation,
                approved=False,
                reason="Solar units only support 'solar_generation' dispatch.",
                actor=actor,
            )
    elif unit.unit_type == DERUnitType.BATTERY:
        if dispatch_type not in (DERDispatchType.CHARGE, DERDispatchType.DISCHARGE):
            return _record_decision(
                operation_type=ControlOperationType.DER_DISPATCH,
                target_reference=target_ref,
                operation=operation,
                approved=False,
                reason="Battery units only support 'charge' or 'discharge' dispatch.",
                actor=actor,
            )
        capacity = unit.battery_capacity_kwh or Decimal("0")
        energy_kwh = requested_power_kw * duration_hours
        if dispatch_type == DERDispatchType.CHARGE:
            max_charge = unit.max_charge_kw or unit.rated_power_kw
            if requested_power_kw > max_charge:
                return _record_decision(
                    operation_type=ControlOperationType.DER_DISPATCH,
                    target_reference=target_ref,
                    operation=operation,
                    approved=False,
                    reason=(
                        f"Charge power {requested_power_kw} kW exceeds max_charge_kw {max_charge} kW."
                    ),
                    actor=actor,
                )
            if unit.state_of_charge_kwh + energy_kwh > capacity:
                return _record_decision(
                    operation_type=ControlOperationType.DER_DISPATCH,
                    target_reference=target_ref,
                    operation=operation,
                    approved=False,
                    reason=(
                        f"Battery capacity exceeded: charging {energy_kwh} kWh would exceed "
                        f"capacity {capacity} kWh (current SoC: {unit.state_of_charge_kwh} kWh)."
                    ),
                    actor=actor,
                )
        else:
            max_discharge = unit.max_discharge_kw or unit.rated_power_kw
            if requested_power_kw > max_discharge:
                return _record_decision(
                    operation_type=ControlOperationType.DER_DISPATCH,
                    target_reference=target_ref,
                    operation=operation,
                    approved=False,
                    reason=(
                        f"Discharge power {requested_power_kw} kW exceeds "
                        f"max_discharge_kw {max_discharge} kW."
                    ),
                    actor=actor,
                )
            if energy_kwh > unit.state_of_charge_kwh:
                return _record_decision(
                    operation_type=ControlOperationType.DER_DISPATCH,
                    target_reference=target_ref,
                    operation=operation,
                    approved=False,
                    reason=(
                        f"Insufficient battery energy: requested {energy_kwh} kWh exceeds "
                        f"available SoC {unit.state_of_charge_kwh} kWh."
                    ),
                    actor=actor,
                )

    return _record_decision(
        operation_type=ControlOperationType.DER_DISPATCH,
        target_reference=target_ref,
        operation=operation,
        approved=True,
        reason="All DER power, energy, and availability safety checks passed.",
        actor=actor,
    )
