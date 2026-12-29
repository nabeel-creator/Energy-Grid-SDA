"""Unit and API tests for Load Forecasting (Sprint 3.1)."""

import uuid
from datetime import UTC, datetime, timedelta
from decimal import Decimal

import pytest
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.core.management import call_command
from rest_framework.test import APIClient

from modules.assets.models import Customer, Feeder, Meter, Substation, Transformer
from modules.forecasting.models import ForecastEvaluation, LoadForecast
from modules.forecasting.services import (
    BASELINE_MODEL_VERSION,
    ML_MODEL_VERSION,
    InsufficientHistoryError,
    aggregate_hourly_demand,
    build_lag_features,
    generate_load_forecasts,
)
from modules.identity.roles import ROLE_CUSTOMER, ROLE_GRID_OPERATOR
from modules.meters.models import MeterReading

User = get_user_model()


def _seed_meter_with_hourly_history(hours: int) -> tuple[Feeder, Meter]:
    sub = Substation.objects.create(
        code="SUB-F1",
        name="Forecast Sub",
        region="North",
        capacity_mw=Decimal("100.00"),
    )
    feeder = Feeder.objects.create(
        code="FDR-F1",
        name="Forecast Feeder",
        substation=sub,
        capacity_mw=Decimal("40.00"),
    )
    trf = Transformer.objects.create(
        code="TRF-F1",
        name="Forecast Trf",
        feeder=feeder,
        rated_capacity_kva=Decimal("500.00"),
    )
    cust = Customer.objects.create(
        customer_number="CUST-F1",
        display_name="Forecast Customer",
        transformer=trf,
    )
    meter = Meter.objects.create(serial_number="MTR-F1", customer=cust)

    base_ts = datetime(2026, 12, 20, 0, 0, tzinfo=UTC)
    readings = []
    for h in range(hours):
        # Simple diurnal synthetic curve (higher during day)
        val = Decimal(str(round(5.0 + (h % 24) * 0.4, 4)))
        readings.append(
            MeterReading(
                meter=meter,
                event_id=uuid.uuid4(),
                reading_timestamp=base_ts + timedelta(hours=h),
                energy_kwh=val,
            )
        )
    MeterReading.objects.bulk_create(readings)
    return feeder, meter


def _operator_client() -> APIClient:
    call_command("setup_roles")
    user = User.objects.create_user(username="op_forecast", password="pw")
    user.groups.add(Group.objects.get(name=ROLE_GRID_OPERATOR))
    client = APIClient()
    client.force_authenticate(user=user)
    return client


@pytest.mark.django_db
def test_insufficient_history_raises_clear_error() -> None:
    _seed_meter_with_hourly_history(hours=12)
    with pytest.raises(InsufficientHistoryError, match="At least 48 contiguous"):
        generate_load_forecasts(target_scope="grid", horizon_hours=24)


@pytest.mark.django_db
def test_chronological_features_have_no_target_leakage() -> None:
    _seed_meter_with_hourly_history(hours=60)
    series = aggregate_hourly_demand(target_scope="grid")
    X, y, baseline_preds, timestamps = build_lag_features(series)

    assert len(X) == 60 - 24
    # First supervised row corresponds to hour index 24; lag_24h must equal hour 0
    assert timestamps[0] == series[24].timestamp
    assert X[0][4] == pytest.approx(series[0].demand_kw)
    assert baseline_preds[0] == pytest.approx(series[0].demand_kw)
    assert y[0] == pytest.approx(series[24].demand_kw)
    # Timestamps remain strictly chronological
    assert timestamps == sorted(timestamps)


@pytest.mark.django_db
def test_generate_and_query_forecasts_apis() -> None:
    feeder, _ = _seed_meter_with_hourly_history(hours=72)

    # Unauthenticated -> 401
    anon = APIClient()
    assert anon.get("/api/forecasts/load/").status_code == 401

    # Customer -> 403
    call_command("setup_roles")
    cust_user = User.objects.create_user(username="cust_f", password="pw")
    cust_user.groups.add(Group.objects.get(name=ROLE_CUSTOMER))
    cust_client = APIClient()
    cust_client.force_authenticate(user=cust_user)
    assert cust_client.get("/api/forecasts/load/").status_code == 403

    op_client = _operator_client()

    # Invalid scope/missing feeder_id -> 400
    bad_resp = op_client.post(
        "/api/forecasts/generate/",
        {"target_scope": "feeder", "horizon_hours": 12},
        format="json",
    )
    assert bad_resp.status_code == 400

    # Valid grid-level forecast generation -> 201
    gen_resp = op_client.post(
        "/api/forecasts/generate/",
        {"target_scope": "grid", "horizon_hours": 24},
        format="json",
    )
    assert gen_resp.status_code == 201
    body = gen_resp.json()
    assert body["baseline_evaluation"]["model_version"] == BASELINE_MODEL_VERSION
    assert body["ml_evaluation"]["model_version"] == ML_MODEL_VERSION
    assert len(body["forecasts"]) == 24
    assert ForecastEvaluation.objects.count() == 2
    assert LoadForecast.objects.count() == 24

    # Feeder-level forecast generation -> 201
    feeder_resp = op_client.post(
        "/api/forecasts/generate/",
        {"target_scope": "feeder", "feeder_id": feeder.id, "horizon_hours": 6},
        format="json",
    )
    assert feeder_resp.status_code == 201
    assert len(feeder_resp.json()["forecasts"]) == 6

    # GET /api/forecasts/load/ returns forecasts, evaluations, and historical demand
    list_resp = op_client.get("/api/forecasts/load/?target_scope=grid")
    assert list_resp.status_code == 200
    list_data = list_resp.json()
    assert len(list_data["forecasts"]) == 24
    assert len(list_data["evaluations"]) == 2
    assert len(list_data["historical_demand"]) == 48
