"""Unit and API tests for Demand Response allocation and fairness (Sprint 3.5)."""

from decimal import Decimal

import pytest
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.core.management import call_command
from rest_framework.test import APIClient

from modules.assets.models import Customer, CustomerCategory, Feeder, Substation, Transformer
from modules.demand_response.models import DemandResponseStatus
from modules.identity.roles import ROLE_GRID_OPERATOR

User = get_user_model()


def _operator_client() -> APIClient:
    call_command("setup_roles")
    user = User.objects.create_user(username="op_dr", password="pw")
    user.groups.add(Group.objects.get(name=ROLE_GRID_OPERATOR))
    client = APIClient()
    client.force_authenticate(user=user)
    return client


def _seed_customers() -> None:
    sub = Substation.objects.create(
        code="SUB-DR", name="DR Sub", region="North", capacity_mw=Decimal("50.00")
    )
    fdr = Feeder.objects.create(
        code="FDR-DR", name="DR Feeder", substation=sub, capacity_mw=Decimal("20.00")
    )
    trf = Transformer.objects.create(
        code="TRF-DR", name="DR Trf", feeder=fdr, rated_capacity_kva=Decimal("500.00")
    )
    Customer.objects.create(
        customer_number="CUST-DR1",
        display_name="Res 1",
        transformer=trf,
        customer_category=CustomerCategory.RESIDENTIAL,  # 2 kW flex
    )
    Customer.objects.create(
        customer_number="CUST-DR2",
        display_name="Com 1",
        transformer=trf,
        customer_category=CustomerCategory.COMMERCIAL,  # 10 kW flex
    )
    Customer.objects.create(
        customer_number="CUST-DR3",
        display_name="Ind 1",
        transformer=trf,
        customer_category=CustomerCategory.INDUSTRIAL,  # 35 kW flex
    )


@pytest.mark.django_db
def test_activate_fails_when_no_eligible_customers() -> None:
    client = _operator_client()
    ev_resp = client.post(
        "/api/demand-response/events/",
        {
            "title": "No Customers Event",
            "start_time": "2026-12-28T17:00:00Z",
            "end_time": "2026-12-28T19:00:00Z",
            "target_reduction_kw": "20.0000",
        },
        format="json",
    )
    assert ev_resp.status_code == 201
    act_resp = client.post(f"/api/demand-response/events/{ev_resp.json()['id']}/activate/")
    assert act_resp.status_code == 400


@pytest.mark.django_db
def test_proportional_allocation_no_overallocation_and_fairness() -> None:
    _seed_customers()
    client = _operator_client()

    # Total flex = 2 + 10 + 35 = 47 kW. Target = 23.5 kW (50% of each)
    ev_resp = client.post(
        "/api/demand-response/events/",
        {
            "title": "Peak Shaving Event",
            "start_time": "2026-12-28T18:00:00Z",
            "end_time": "2026-12-28T20:00:00Z",
            "target_reduction_kw": "23.5000",
        },
        format="json",
    )
    assert ev_resp.status_code == 201
    ev_id = ev_resp.json()["id"]

    act_resp = client.post(f"/api/demand-response/events/{ev_id}/activate/")
    assert act_resp.status_code == 200
    data = act_resp.json()
    assert data["status"] == DemandResponseStatus.ACTIVE
    assert Decimal(data["expected_reduction_kw"]) == Decimal("23.5000")
    assert Decimal(data["fairness_spread_pct"]) == Decimal("0.00")

    for p in data["participations"]:
        assert Decimal(p["requested_reduction_kw"]) <= Decimal(p["eligible_flexible_load_kw"])

    # Insufficient flexible capacity: target 100 kW > 47 kW -> capped at 47 kW, never over-allocated
    ev2_resp = client.post(
        "/api/demand-response/events/",
        {
            "title": "Extreme Peak Event",
            "start_time": "2026-12-29T18:00:00Z",
            "end_time": "2026-12-29T20:00:00Z",
            "target_reduction_kw": "100.0000",
        },
        format="json",
    )
    act2_resp = client.post(f"/api/demand-response/events/{ev2_resp.json()['id']}/activate/")
    assert act2_resp.status_code == 200
    assert Decimal(act2_resp.json()["expected_reduction_kw"]) == Decimal("47.0000")
