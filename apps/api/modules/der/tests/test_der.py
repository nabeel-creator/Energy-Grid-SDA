"""Unit and API tests for Simulated DER Management (Sprint 3.4)."""

from decimal import Decimal

import pytest
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.core.management import call_command
from rest_framework.test import APIClient

from modules.audit.models import ControlAuditLog, ControlOperationType, SafetyDecisionStatus
from modules.der.models import DERDispatchStatus, DERUnitType
from modules.identity.roles import ROLE_GRID_OPERATOR

User = get_user_model()


def _operator_client() -> APIClient:
    call_command("setup_roles")
    user = User.objects.create_user(username="op_der", password="pw")
    user.groups.add(Group.objects.get(name=ROLE_GRID_OPERATOR))
    client = APIClient()
    client.force_authenticate(user=user)
    return client


@pytest.mark.django_db
def test_solar_generation_simulation_daylight_and_night() -> None:
    client = _operator_client()
    unit_resp = client.post(
        "/api/der/units/",
        {
            "name": "Solar-North-1",
            "unit_type": DERUnitType.SOLAR,
            "rated_power_kw": "100.00",
        },
        format="json",
    )
    assert unit_resp.status_code == 201
    unit_id = unit_resp.json()["id"]

    # Noon, clear sky -> full 100 kWh over 1h
    noon_resp = client.post(
        f"/api/der/units/{unit_id}/dispatch/",
        {
            "dispatch_type": "solar_generation",
            "requested_power_kw": "100.00",
            "duration_hours": "1.00",
            "simulated_weather": "clear",
            "hour_of_day": 12,
        },
        format="json",
    )
    assert noon_resp.status_code == 201
    assert Decimal(noon_resp.json()["simulated_energy_kwh"]) == Decimal("100.0000")

    # Midnight -> 0 kWh
    night_resp = client.post(
        f"/api/der/units/{unit_id}/dispatch/",
        {
            "dispatch_type": "solar_generation",
            "requested_power_kw": "100.00",
            "duration_hours": "1.00",
            "simulated_weather": "clear",
            "hour_of_day": 2,
        },
        format="json",
    )
    assert night_resp.status_code == 201
    assert Decimal(night_resp.json()["simulated_energy_kwh"]) == Decimal("0.0000")


@pytest.mark.django_db
def test_battery_charge_discharge_and_safety_violations() -> None:
    client = _operator_client()
    bat_resp = client.post(
        "/api/der/units/",
        {
            "name": "Battery-East-1",
            "unit_type": DERUnitType.BATTERY,
            "rated_power_kw": "50.00",
            "battery_capacity_kwh": "100.00",
            "state_of_charge_kwh": "20.00",
            "max_charge_kw": "40.00",
            "max_discharge_kw": "40.00",
        },
        format="json",
    )
    assert bat_resp.status_code == 201
    bat_id = bat_resp.json()["id"]

    # 1. Valid charge: +30 kWh -> SoC becomes 50 kWh
    charge_resp = client.post(
        f"/api/der/units/{bat_id}/dispatch/",
        {
            "dispatch_type": "charge",
            "requested_power_kw": "30.00",
            "duration_hours": "1.00",
        },
        format="json",
    )
    assert charge_resp.status_code == 201
    assert charge_resp.json()["status"] == DERDispatchStatus.EXECUTED
    assert Decimal(client.get(f"/api/der/units/{bat_id}/").json()["state_of_charge_kwh"]) == Decimal(
        "50.00"
    )

    # 2. Valid discharge: -25 kWh -> SoC becomes 25 kWh
    discharge_resp = client.post(
        f"/api/der/units/{bat_id}/dispatch/",
        {
            "dispatch_type": "discharge",
            "requested_power_kw": "25.00",
            "duration_hours": "1.00",
        },
        format="json",
    )
    assert discharge_resp.status_code == 201
    assert Decimal(client.get(f"/api/der/units/{bat_id}/").json()["state_of_charge_kwh"]) == Decimal(
        "25.00"
    )

    # 3. Insufficient battery energy: request 40 kW * 1h = 40 kWh > 25 kWh SoC -> 400
    low_soc_resp = client.post(
        f"/api/der/units/{bat_id}/dispatch/",
        {
            "dispatch_type": "discharge",
            "requested_power_kw": "40.00",
            "duration_hours": "1.00",
        },
        format="json",
    )
    assert low_soc_resp.status_code == 400
    assert "insufficient battery energy" in low_soc_resp.json()["detail"].lower()

    # 4. Power-limit violation: request 60 kW > 50 kW rated -> 400
    over_power_resp = client.post(
        f"/api/der/units/{bat_id}/dispatch/",
        {
            "dispatch_type": "charge",
            "requested_power_kw": "60.00",
            "duration_hours": "1.00",
        },
        format="json",
    )
    assert over_power_resp.status_code == 400
    assert "power limit violation" in over_power_resp.json()["detail"].lower()

    assert (
        ControlAuditLog.objects.filter(
            operation_type=ControlOperationType.DER_DISPATCH,
            decision=SafetyDecisionStatus.REJECTED,
        ).count()
        == 2
    )
