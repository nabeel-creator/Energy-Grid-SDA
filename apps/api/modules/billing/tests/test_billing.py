"""Unit and API tests for Tariffs and Customer Billing (Sprint 3.5)."""

import uuid
from decimal import Decimal

import pytest
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.core.management import call_command
from rest_framework.test import APIClient

from modules.assets.models import Customer, Feeder, Meter, Substation, Transformer
from modules.billing.models import Bill, BillStatus
from modules.identity.roles import ROLE_GRID_OPERATOR
from modules.meters.models import MeterReading

User = get_user_model()


def _operator_client() -> APIClient:
    call_command("setup_roles")
    user = User.objects.create_user(username="op_bill", password="pw")
    user.groups.add(Group.objects.get(name=ROLE_GRID_OPERATOR))
    client = APIClient()
    client.force_authenticate(user=user)
    return client


def _create_customer_with_meter() -> tuple[Customer, Meter]:
    sub = Substation.objects.create(
        code="SUB-B", name="Billing Sub", region="South", capacity_mw=Decimal("50.00")
    )
    fdr = Feeder.objects.create(
        code="FDR-B", name="Billing Feeder", substation=sub, capacity_mw=Decimal("20.00")
    )
    trf = Transformer.objects.create(
        code="TRF-B", name="Billing Trf", feeder=fdr, rated_capacity_kva=Decimal("500.00")
    )
    cust = Customer.objects.create(
        customer_number="CUST-B1", display_name="Billing Customer", transformer=trf
    )
    meter = Meter.objects.create(serial_number="MTR-B1", customer=cust)
    return cust, meter


@pytest.mark.django_db
def test_billing_zero_consumption_valid_readings_idempotency_and_revisions() -> None:
    cust, meter = _create_customer_with_meter()
    client = _operator_client()

    tariff_resp = client.post(
        "/api/tariffs/",
        {
            "name": "Standard 2026",
            "rate_per_kwh": "0.2000",
            "fixed_charge": "10.00",
            "effective_start_date": "2026-12-01",
            "is_active": True,
        },
        format="json",
    )
    assert tariff_resp.status_code == 201
    tariff_id = tariff_resp.json()["id"]

    # 1. Zero consumption -> only fixed charge ($10.00)
    zero_resp = client.post(
        "/api/billing/generate/",
        {
            "customer_id": cust.id,
            "tariff_id": tariff_id,
            "billing_period_start": "2026-12-01",
            "billing_period_end": "2026-12-31",
        },
        format="json",
    )
    assert zero_resp.status_code == 201
    assert zero_resp.json()["created"] is True
    assert Decimal(zero_resp.json()["bill"]["total_amount"]) == Decimal("10.00")
    assert zero_resp.json()["bill"]["revision_number"] == 1

    # 2. Re-running with no reading changes does NOT duplicate bill
    dup_resp = client.post(
        "/api/billing/generate/",
        {
            "customer_id": cust.id,
            "tariff_id": tariff_id,
            "billing_period_start": "2026-12-01",
            "billing_period_end": "2026-12-31",
        },
        format="json",
    )
    assert dup_resp.status_code == 200
    assert dup_resp.json()["created"] is False
    assert Bill.objects.count() == 1

    # 3. Corrected/new reading arrives (50 kWh) -> previous bill superseded, revision 2 issued ($20.00)
    MeterReading.objects.create(
        meter=meter,
        event_id=uuid.uuid4(),
        reading_timestamp="2026-12-15T12:00:00Z",
        energy_kwh=Decimal("50.0000"),
    )
    rev_resp = client.post(
        "/api/billing/generate/",
        {
            "customer_id": cust.id,
            "tariff_id": tariff_id,
            "billing_period_start": "2026-12-01",
            "billing_period_end": "2026-12-31",
        },
        format="json",
    )
    assert rev_resp.status_code == 201
    assert rev_resp.json()["created"] is True
    rev2 = rev_resp.json()["bill"]
    assert rev2["revision_number"] == 2
    assert Decimal(rev2["energy_charge"]) == Decimal("10.00")
    assert Decimal(rev2["total_amount"]) == Decimal("20.00")

    bills_resp = client.get(f"/api/customers/{cust.id}/bills/")
    assert bills_resp.status_code == 200
    results = bills_resp.json()["results"]
    assert len(results) == 2
    assert results[0]["status"] == BillStatus.ISSUED
    assert results[1]["status"] == BillStatus.SUPERSEDED
