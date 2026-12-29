"""API tests for Dashboard Summary and System Status endpoints."""

import pytest
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.core.management import call_command
from rest_framework.test import APIClient

from modules.identity.roles import ROLE_CUSTOMER, ROLE_GRID_OPERATOR

User = get_user_model()


@pytest.mark.django_db
def test_dashboard_summary_returns_counts_and_requires_internal_role() -> None:
    call_command("setup_roles")
    call_command("seed_demo_data")

    client = APIClient()
    assert client.get("/api/dashboard/summary/").status_code == 401

    customer = User.objects.create_user(username="cust_dash", password="pw")
    customer.groups.add(Group.objects.get(name=ROLE_CUSTOMER))
    client.force_authenticate(user=customer)
    assert client.get("/api/dashboard/summary/").status_code == 403

    operator = User.objects.create_user(username="op_dash", password="pw")
    operator.groups.add(Group.objects.get(name=ROLE_GRID_OPERATOR))
    client.force_authenticate(user=operator)

    resp = client.get("/api/dashboard/summary/")
    assert resp.status_code == 200
    data = resp.json()
    assert data["simulation_mode"] == "simulated"
    assert data["counts"]["substations"] == 2
    assert data["counts"]["feeders"] == 4
    assert data["counts"]["transformers"] == 8
    assert data["counts"]["customers"] == 40
    assert data["counts"]["active_meters"] == 40
    assert data["counts"]["total_readings"] == 0
    assert data["recent_readings"] == []


@pytest.mark.django_db
def test_system_status_reports_live_database_and_broker_state(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    call_command("setup_roles")
    operator = User.objects.create_user(username="op_status", password="pw")
    operator.groups.add(Group.objects.get(name=ROLE_GRID_OPERATOR))

    monkeypatch.setattr(
        "common.dashboard_views._check_redpanda_and_consumer",
        lambda: (
            {"status": "unhealthy", "detail": "Broker unreachable"},
            {"status": "unhealthy", "detail": "Cannot verify consumer"},
        ),
    )

    client = APIClient()
    client.force_authenticate(user=operator)
    resp = client.get("/api/system/status/")
    assert resp.status_code == 200
    deps = resp.json()["dependencies"]
    assert deps["api"]["status"] == "healthy"
    assert deps["database"]["status"] == "healthy"
    assert deps["redpanda"]["status"] == "unhealthy"
    assert deps["meter_consumer"]["status"] == "unhealthy"
