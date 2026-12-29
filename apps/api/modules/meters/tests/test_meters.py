"""Unit and API tests for MeterReading model, ingestion API, consumer, and commands."""

import uuid
from datetime import UTC, datetime, timedelta
from decimal import Decimal

import pytest
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.management import call_command
from rest_framework.exceptions import ValidationError as DRFValidationError
from rest_framework.test import APIClient

from modules.assets.models import Customer, Feeder, Meter, Substation, Transformer
from modules.identity.roles import ROLE_CUSTOMER, ROLE_GRID_OPERATOR
from modules.meters.kafka import BrokerUnavailableError
from modules.meters.models import MeterReading
from modules.meters.services import process_meter_reading_event

User = get_user_model()


def _create_sample_meter() -> Meter:
    sub = Substation.objects.create(
        code="SUB-M1",
        name="Meter Test Substation",
        region="North",
        capacity_mw=Decimal("50.00"),
    )
    fdr = Feeder.objects.create(
        code="FDR-M1",
        name="Meter Test Feeder",
        substation=sub,
        capacity_mw=Decimal("10.00"),
    )
    trf = Transformer.objects.create(
        code="TRF-M1",
        name="Meter Test Transformer",
        feeder=fdr,
        rated_capacity_kva=Decimal("250.00"),
    )
    cust = Customer.objects.create(
        customer_number="CUST-M1",
        display_name="Meter Test Customer",
        transformer=trf,
    )
    return Meter.objects.create(serial_number="MTR-M1", customer=cust)


def _operator_client() -> APIClient:
    call_command("setup_roles")
    user = User.objects.create_user(username="op_meter", password="pw")
    user.groups.add(Group.objects.get(name=ROLE_GRID_OPERATOR))
    client = APIClient()
    client.force_authenticate(user=user)
    return client


@pytest.mark.django_db
def test_meter_reading_rejects_negative_energy_and_allows_out_of_order() -> None:
    meter = _create_sample_meter()
    bad = MeterReading(
        meter=meter,
        event_id=uuid.uuid4(),
        reading_timestamp=datetime.now(tz=UTC),
        energy_kwh=Decimal("-0.5000"),
    )
    with pytest.raises(DjangoValidationError):
        bad.full_clean()

    later_ts = datetime.now(tz=UTC)
    earlier_ts = later_ts - timedelta(hours=2)
    MeterReading.objects.create(
        meter=meter,
        event_id=uuid.uuid4(),
        reading_timestamp=later_ts,
        energy_kwh=Decimal("1.5000"),
    )
    MeterReading.objects.create(
        meter=meter,
        event_id=uuid.uuid4(),
        reading_timestamp=earlier_ts,
        energy_kwh=Decimal("0.7500"),
    )
    assert MeterReading.objects.count() == 2


@pytest.mark.django_db
def test_process_meter_reading_event_is_idempotent_and_validates() -> None:
    meter = _create_sample_meter()
    event_id = str(uuid.uuid4())
    payload = {
        "event_id": event_id,
        "meter_id": meter.id,
        "reading_timestamp": "2026-12-28T10:00:00Z",
        "energy_kwh": "2.4500",
        "voltage_v": "230.50",
        "current_a": "10.20",
    }

    reading, created = process_meter_reading_event(payload)
    assert created is True
    assert reading is not None
    assert reading.energy_kwh == Decimal("2.4500")

    # Duplicate event_id is ignored without raising or duplicating
    dup_reading, dup_created = process_meter_reading_event(payload)
    assert dup_created is False
    assert dup_reading is None
    assert MeterReading.objects.count() == 1

    # Invalid meter_id raises DRFValidationError
    with pytest.raises(DRFValidationError):
        process_meter_reading_event({**payload, "event_id": str(uuid.uuid4()), "meter_id": 99999})


@pytest.mark.django_db
def test_meter_ingestion_endpoint_publishes_to_redpanda_and_handles_errors(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    meter = _create_sample_meter()
    published_events: list[dict[str, object]] = []

    def _fake_publish(payload: dict[str, object]) -> None:
        published_events.append(payload)

    monkeypatch.setattr("modules.meters.views.publish_meter_reading_event", _fake_publish)

    # Unauthenticated -> 401
    anon_client = APIClient()
    assert anon_client.post("/api/meters/readings/", {}, format="json").status_code == 401

    # Customer -> 403
    call_command("setup_roles")
    cust_user = User.objects.create_user(username="cust_m", password="pw")
    cust_user.groups.add(Group.objects.get(name=ROLE_CUSTOMER))
    cust_client = APIClient()
    cust_client.force_authenticate(user=cust_user)
    assert cust_client.post("/api/meters/readings/", {}, format="json").status_code == 403

    # Grid Operator -> 202 Accepted
    op_client = _operator_client()
    resp = op_client.post(
        "/api/meters/readings/",
        {
            "meter_id": meter.id,
            "reading_timestamp": "2026-12-28T10:00:00Z",
            "energy_kwh": "3.1250",
            "voltage_v": "231.00",
        },
        format="json",
    )
    assert resp.status_code == 202
    assert resp.json()["status"] == "accepted"
    assert len(published_events) == 1
    assert MeterReading.objects.count() == 0  # Not stored until consumer processes event

    # Negative energy -> 400
    bad_resp = op_client.post(
        "/api/meters/readings/",
        {
            "meter_id": meter.id,
            "reading_timestamp": "2026-12-28T10:00:00Z",
            "energy_kwh": "-1.0000",
        },
        format="json",
    )
    assert bad_resp.status_code == 400

    # Broker unavailable -> 503
    def _failing_publish(_payload: dict[str, object]) -> None:
        raise BrokerUnavailableError("Broker down")

    monkeypatch.setattr("modules.meters.views.publish_meter_reading_event", _failing_publish)
    down_resp = op_client.post(
        "/api/meters/readings/",
        {
            "meter_id": meter.id,
            "reading_timestamp": "2026-12-28T10:00:00Z",
            "energy_kwh": "1.0000",
        },
        format="json",
    )
    assert down_resp.status_code == 503


@pytest.mark.django_db
def test_meter_readings_query_filtering() -> None:
    meter = _create_sample_meter()
    op_client = _operator_client()

    MeterReading.objects.create(
        meter=meter,
        event_id=uuid.uuid4(),
        reading_timestamp="2026-12-27T10:00:00Z",
        energy_kwh=Decimal("1.0000"),
    )
    MeterReading.objects.create(
        meter=meter,
        event_id=uuid.uuid4(),
        reading_timestamp="2026-12-28T12:00:00Z",
        energy_kwh=Decimal("2.0000"),
    )

    resp = op_client.get(f"/api/meters/readings/?meter={meter.id}&date_from=2026-12-28")
    assert resp.status_code == 200
    assert resp.json()["count"] == 1
    assert resp.json()["results"][0]["energy_kwh"] == "2.0000"


@pytest.mark.django_db
def test_seed_demo_data_and_simulate_meter_readings(monkeypatch: pytest.MonkeyPatch) -> None:
    call_command("seed_demo_data")
    call_command("seed_demo_data")  # Idempotent

    assert Substation.objects.count() == 2
    assert Feeder.objects.count() == 4
    assert Transformer.objects.count() == 8
    assert Customer.objects.count() == 40
    assert Meter.objects.count() == 40

    published: list[dict[str, object]] = []
    monkeypatch.setattr(
        "modules.meters.management.commands.simulate_meter_readings.publish_meter_reading_event",
        lambda payload: published.append(payload),
    )

    call_command("simulate_meter_readings", count=5, seed=42)
    assert len(published) == 5
