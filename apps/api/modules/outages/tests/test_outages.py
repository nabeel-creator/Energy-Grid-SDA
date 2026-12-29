"""Unit and API tests for Outage Management & Topology Extensions (Sprint 3.2)."""

from decimal import Decimal

import pytest
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.core.management import call_command
from rest_framework.test import APIClient

from modules.assets.models import AssetStatus, Customer, Feeder, Substation, Transformer
from modules.identity.roles import ROLE_CUSTOMER, ROLE_GRID_OPERATOR
from modules.outages.models import Outage, OutageAffectedCustomer, OutageStatus
from modules.topology.models import GridConnection, GridSwitch

User = get_user_model()


def _create_two_feeder_grid() -> dict[str, object]:
    sub = Substation.objects.create(
        code="SUB-O1",
        name="Outage Test Sub",
        region="East",
        capacity_mw=Decimal("100.00"),
    )
    fdr1 = Feeder.objects.create(
        code="FDR-O1",
        name="Feeder 1",
        substation=sub,
        capacity_mw=Decimal("30.00"),
    )
    fdr2 = Feeder.objects.create(
        code="FDR-O2",
        name="Feeder 2",
        substation=sub,
        capacity_mw=Decimal("30.00"),
    )
    trf1 = Transformer.objects.create(
        code="TRF-O1",
        name="Transformer 1",
        feeder=fdr1,
        rated_capacity_kva=Decimal("500.00"),
    )
    trf2 = Transformer.objects.create(
        code="TRF-O2",
        name="Transformer 2",
        feeder=fdr2,
        rated_capacity_kva=Decimal("500.00"),
    )
    c1 = Customer.objects.create(
        customer_number="CUST-O1",
        display_name="Customer 1",
        transformer=trf1,
    )
    c2 = Customer.objects.create(
        customer_number="CUST-O2",
        display_name="Customer 2",
        transformer=trf1,
    )
    c3 = Customer.objects.create(
        customer_number="CUST-O3",
        display_name="Customer 3",
        transformer=trf2,
    )
    return {
        "sub": sub,
        "fdr1": fdr1,
        "fdr2": fdr2,
        "trf1": trf1,
        "trf2": trf2,
        "c1": c1,
        "c2": c2,
        "c3": c3,
    }


def _operator_client() -> APIClient:
    call_command("setup_roles")
    user = User.objects.create_user(username="op_outage", password="pw")
    user.groups.add(Group.objects.get(name=ROLE_GRID_OPERATOR))
    client = APIClient()
    client.force_authenticate(user=user)
    return client


@pytest.mark.django_db
def test_valid_fault_identifies_affected_customers_and_rejects_duplicate() -> None:
    grid = _create_two_feeder_grid()
    fdr1: Feeder = grid["fdr1"]  # type: ignore[assignment]
    c1: Customer = grid["c1"]  # type: ignore[assignment]
    c2: Customer = grid["c2"]  # type: ignore[assignment]

    # Auth checks
    anon = APIClient()
    assert anon.get("/api/outages/").status_code == 401

    call_command("setup_roles")
    cust_user = User.objects.create_user(username="cust_out", password="pw")
    cust_user.groups.add(Group.objects.get(name=ROLE_CUSTOMER))
    cust_client = APIClient()
    cust_client.force_authenticate(user=cust_user)
    assert cust_client.get("/api/outages/").status_code == 403

    op = _operator_client()
    resp = op.post(
        "/api/outages/",
        {"feeder": fdr1.id, "severity": "high", "description": "Line trip"},
        format="json",
    )
    assert resp.status_code == 201
    outage_data = resp.json()
    assert outage_data["status"] == OutageStatus.CONFIRMED
    assert outage_data["affected_customers_count"] == 2
    assert outage_data["affected_region"] == "East"

    fdr1.refresh_from_db()
    assert fdr1.status == AssetStatus.INACTIVE

    affected_resp = op.get(f"/api/outages/{outage_data['id']}/affected-customers/")
    assert affected_resp.status_code == 200
    affected_ids = {c["customer_id"] for c in affected_resp.json()["customers"]}
    assert affected_ids == {c1.id, c2.id}

    # Duplicate active outage on same feeder -> 409 Conflict
    dup_resp = op.post(
        "/api/outages/",
        {"feeder": fdr1.id, "severity": "high"},
        format="json",
    )
    assert dup_resp.status_code == 409


@pytest.mark.django_db
def test_unavailable_asset_rejected_for_new_outage() -> None:
    grid = _create_two_feeder_grid()
    fdr2: Feeder = grid["fdr2"]  # type: ignore[assignment]
    fdr2.status = AssetStatus.MAINTENANCE
    fdr2.save(update_fields=["status"])

    op = _operator_client()
    resp = op.post("/api/outages/", {"feeder": fdr2.id}, format="json")
    assert resp.status_code == 400


@pytest.mark.django_db
def test_alternative_closed_connection_keeps_customers_energized() -> None:
    grid = _create_two_feeder_grid()
    fdr1: Feeder = grid["fdr1"]  # type: ignore[assignment]
    fdr2: Feeder = grid["fdr2"]  # type: ignore[assignment]
    trf1: Transformer = grid["trf1"]  # type: ignore[assignment]

    # Closed tie switch from Feeder 2 to Transformer 1
    conn = GridConnection.objects.create(
        code="TIE-01",
        source_node=f"feeder-{fdr2.id}",
        target_node=f"transformer-{trf1.id}",
        capacity_mw=Decimal("20.00"),
        is_normally_open=True,
        is_faulted=False,
        is_switchable=True,
    )
    GridSwitch.objects.create(
        code="SW-01",
        name="Tie Switch 1",
        connection=conn,
        is_closed=True,
    )

    op = _operator_client()
    resp = op.post("/api/outages/", {"feeder": fdr1.id}, format="json")
    assert resp.status_code == 201
    # Because TIE-01 is closed, TRF-O1 remains energized from FDR-O2!
    assert resp.json()["affected_customers_count"] == 0
    assert OutageAffectedCustomer.objects.count() == 0


@pytest.mark.django_db
def test_simulate_fault_management_command() -> None:
    grid = _create_two_feeder_grid()
    fdr1: Feeder = grid["fdr1"]  # type: ignore[assignment]
    call_command("simulate_fault", feeder_code=fdr1.code)
    assert Outage.objects.count() == 1
    assert OutageAffectedCustomer.objects.count() == 2
