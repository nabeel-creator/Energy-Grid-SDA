"""Genuine smoke tests for the initialized Django modular monolith API."""

import pytest
from django.apps import apps
from django.test import Client

EXPECTED_MODULES = {
    "identity",
    "assets",
    "meters",
    "topology",
    "forecasting",
    "outages",
    "restoration",
    "der",
    "demand_response",
    "billing",
    "audit",
}


def test_health_endpoint_returns_simulated_status(client: Client) -> None:
    response = client.get("/api/health/")
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["service"] == "national-energy-grid-api"
    assert payload["simulation_mode"] == "simulated"


@pytest.mark.django_db
def test_all_domain_modules_registered() -> None:
    installed_labels = {cfg.label for cfg in apps.get_app_configs()}
    missing = EXPECTED_MODULES - installed_labels
    assert not missing, f"Missing Django modules: {sorted(missing)}"
