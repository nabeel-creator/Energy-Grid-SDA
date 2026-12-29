"""Unit and API tests for Restoration Optimization & Independent Safety Validation (Sprint 3.3)."""

from decimal import Decimal

import pytest
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.core.management import call_command
from rest_framework.test import APIClient

from modules.assets.models import Customer, CustomerCategory, Feeder, Substation, Transformer
from modules.audit.models import ControlAuditLog, SafetyDecisionStatus
from modules.identity.roles import ROLE_GRID_OPERATOR
from modules.outages.models import FaultType, OutageStatus
from modules.outages.services import report_and_correlate_outage
from modules.restoration.models import RestorationPlanStatus
from modules.topology.models import GridConnection, GridSwitch

User = get_user_model()


def _operator_client() -> APIClient:
    call_command("setup_roles")
    user = User.objects.create_user(username="op_restore", password="pw")
    user.groups.add(Group.objects.get(name=ROLE_GRID_OPERATOR))
    client = APIClient()
    client.force_authenticate(user=user)
    return client


def _setup_restoration_scenario(
    alt_feeder_capacity_mw: Decimal = Decimal("10.00"),
    faulted_tie: bool = False,
    prefix: str = "R1",
) -> dict[str, object]:
    sub = Substation.objects.create(
        code=f"SUB-{prefix}",
        name="Restoration Sub",
        region="West",
        capacity_mw=Decimal("100.00"),
    )
    fdr_faulted = Feeder.objects.create(
        code=f"FDR-{prefix}A",
        name="Faulted Feeder",
        substation=sub,
        capacity_mw=Decimal("10.00"),
    )
    fdr_alt = Feeder.objects.create(
        code=f"FDR-{prefix}B",
        name="Alternate Feeder",
        substation=sub,
        capacity_mw=alt_feeder_capacity_mw,
    )
    trf1 = Transformer.objects.create(
        code=f"TRF-{prefix}1",
        name="Load Group 1",
        feeder=fdr_faulted,
        rated_capacity_kva=Decimal("500.00"),
    )
    trf2 = Transformer.objects.create(
        code=f"TRF-{prefix}2",
        name="Load Group 2",
        feeder=fdr_faulted,
        rated_capacity_kva=Decimal("500.00"),
    )
    # TRF-1 has 1 industrial customer (60 kW)
    Customer.objects.create(
        customer_number=f"CUST-{prefix}1",
        display_name="Industrial Plant 1",
        transformer=trf1,
        customer_category=CustomerCategory.INDUSTRIAL,
    )
    # TRF-2 has 1 commercial customer (15 kW)
    Customer.objects.create(
        customer_number=f"CUST-{prefix}2",
        display_name="Commercial Shop 2",
        transformer=trf2,
        customer_category=CustomerCategory.COMMERCIAL,
    )

    conn1 = GridConnection.objects.create(
        code=f"TIE-{prefix}1",
        source_node=f"feeder-{fdr_alt.id}",
        target_node=f"transformer-{trf1.id}",
        capacity_mw=Decimal("5.00"),
        is_normally_open=True,
        is_faulted=faulted_tie,
        is_switchable=True,
    )
    sw1 = GridSwitch.objects.create(
        code=f"SW-{prefix}1",
        name="Switch 1",
        connection=conn1,
        is_closed=False,
    )
    conn2 = GridConnection.objects.create(
        code=f"TIE-{prefix}2",
        source_node=f"feeder-{fdr_alt.id}",
        target_node=f"transformer-{trf2.id}",
        capacity_mw=Decimal("5.00"),
        is_normally_open=True,
        is_faulted=False,
        is_switchable=True,
    )
    sw2 = GridSwitch.objects.create(
        code=f"SW-{prefix}2",
        name="Switch 2",
        connection=conn2,
        is_closed=False,
    )

    outage = report_and_correlate_outage(
        fault_type=FaultType.FEEDER_FAULT,
        feeder_id=fdr_faulted.id,
    )
    return {
        "outage": outage,
        "conn1": conn1,
        "sw1": sw1,
        "conn2": conn2,
        "sw2": sw2,
    }


@pytest.mark.django_db
def test_no_feasible_restoration_when_no_connections_exist() -> None:
    sub = Substation.objects.create(
        code="SUB-NF", name="Sub NF", region="North", capacity_mw=Decimal("50.00")
    )
    fdr = Feeder.objects.create(
        code="FDR-NF", name="Feeder NF", substation=sub, capacity_mw=Decimal("10.00")
    )
    trf = Transformer.objects.create(
        code="TRF-NF", name="Trf NF", feeder=fdr, rated_capacity_kva=Decimal("200.00")
    )
    Customer.objects.create(
        customer_number="CUST-NF", display_name="Cust NF", transformer=trf
    )
    outage = report_and_correlate_outage(fault_type=FaultType.FEEDER_FAULT, feeder_id=fdr.id)

    client = _operator_client()
    resp = client.post(
        f"/api/outages/{outage.id}/restoration-plan/",
        {"algorithm": "both"},
        format="json",
    )
    assert resp.status_code == 201
    plans = resp.json()
    assert len(plans) == 2
    for p in plans:
        assert p["status"] == RestorationPlanStatus.INFEASIBLE
        assert p["restored_customers_count"] == 0
        assert p["capacity_violations"] == 0


@pytest.mark.django_db
def test_feasible_restoration_greedy_ortools_approve_and_execute() -> None:
    data = _setup_restoration_scenario(alt_feeder_capacity_mw=Decimal("10.00"))
    outage = data["outage"]
    sw1: GridSwitch = data["sw1"]  # type: ignore[assignment]
    sw2: GridSwitch = data["sw2"]  # type: ignore[assignment]

    client = _operator_client()
    resp = client.post(
        f"/api/outages/{outage.id}/restoration-plan/",  # type: ignore[attr-defined]
        {"algorithm": "both"},
        format="json",
    )
    assert resp.status_code == 201
    plans = resp.json()
    assert len(plans) == 2

    ortools_plan = next(p for p in plans if p["algorithm"] == "ortools")
    greedy_plan = next(p for p in plans if p["algorithm"] == "greedy")
    assert ortools_plan["restored_customers_count"] == 2
    assert greedy_plan["restored_customers_count"] == 2
    assert ortools_plan["capacity_violations"] == 0
    assert greedy_plan["capacity_violations"] == 0

    # Approve OR-Tools plan
    app_resp = client.post(f"/api/restoration/plans/{ortools_plan['id']}/approve/")
    assert app_resp.status_code == 200
    assert app_resp.json()["status"] == RestorationPlanStatus.APPROVED

    # Execute OR-Tools plan (triggers independent safety validator)
    exec_resp = client.post(f"/api/restoration/plans/{ortools_plan['id']}/execute/")
    assert exec_resp.status_code == 200
    assert exec_resp.json()["status"] == RestorationPlanStatus.EXECUTED

    sw1.refresh_from_db()
    sw2.refresh_from_db()
    assert sw1.is_closed is True
    assert sw2.is_closed is True

    outage.refresh_from_db()  # type: ignore[attr-defined]
    assert outage.status == OutageStatus.RESOLVED  # type: ignore[attr-defined]
    assert ControlAuditLog.objects.filter(decision=SafetyDecisionStatus.APPROVED).count() == 2


@pytest.mark.django_db
def test_capacity_constraint_limits_restored_load() -> None:
    # 0.05 MW = 50 kW: cannot fit 60 kW industrial, only 15 kW commercial fits!
    data = _setup_restoration_scenario(alt_feeder_capacity_mw=Decimal("0.05"))
    outage = data["outage"]

    client = _operator_client()
    resp = client.post(
        f"/api/outages/{outage.id}/restoration-plan/",  # type: ignore[attr-defined]
        {"algorithm": "ortools"},
        format="json",
    )
    assert resp.status_code == 201
    plan = resp.json()[0]
    assert plan["restored_customers_count"] == 1
    assert Decimal(plan["restored_demand_kw"]) == Decimal("15.0000")
    assert plan["capacity_violations"] == 0


@pytest.mark.django_db
def test_faulted_connection_is_excluded_from_candidates() -> None:
    data_faulted = _setup_restoration_scenario(faulted_tie=True, prefix="R2")
    outage_faulted = data_faulted["outage"]
    client = _operator_client()
    resp2 = client.post(
        f"/api/outages/{outage_faulted.id}/restoration-plan/",  # type: ignore[attr-defined]
        {"algorithm": "ortools"},
        format="json",
    )
    assert resp2.status_code == 201
    plan2 = resp2.json()[0]
    assert len(plan2["steps"]) == 1
    assert plan2["steps"][0]["connection_code"] == "TIE-R22"


@pytest.mark.django_db
def test_safety_validator_rejects_faulted_switch_on_execute() -> None:
    data = _setup_restoration_scenario(alt_feeder_capacity_mw=Decimal("10.00"))
    outage = data["outage"]
    conn1: GridConnection = data["conn1"]  # type: ignore[assignment]

    client = _operator_client()
    resp = client.post(
        f"/api/outages/{outage.id}/restoration-plan/",  # type: ignore[attr-defined]
        {"algorithm": "ortools"},
        format="json",
    )
    plan_id = resp.json()[0]["id"]
    client.post(f"/api/restoration/plans/{plan_id}/approve/")

    # Simulate conn1 becoming faulted AFTER plan approval, BEFORE execution
    conn1.is_faulted = True
    conn1.save(update_fields=["is_faulted"])

    exec_resp = client.post(f"/api/restoration/plans/{plan_id}/execute/")
    assert exec_resp.status_code == 400
    assert "faulted" in exec_resp.json()["detail"].lower()
    assert ControlAuditLog.objects.filter(decision=SafetyDecisionStatus.REJECTED).count() == 1
