"""Contract smoke tests for versioned event schemas."""

from datetime import UTC, datetime
from uuid import uuid4

import pytest
from pydantic import ValidationError

from packages.event_contracts import MeterReadingEventV1


def test_meter_reading_event_contract_validation() -> None:
    event = MeterReadingEventV1(
        event_id=uuid4(),
        occurred_at=datetime.now(tz=UTC),
        idempotency_key="meter-001:2026-12-20T00:00:00Z",
        meter_id="meter-001",
        reading_kwh=12.45,
        voltage_v=230.0,
    )
    assert event.schema_version == "1.0.0"
    assert event.is_simulated is True
    assert event.is_correction is False


def test_meter_reading_event_rejects_negative_kwh() -> None:
    with pytest.raises(ValidationError):
        MeterReadingEventV1(
            event_id=uuid4(),
            occurred_at=datetime.now(tz=UTC),
            idempotency_key="meter-001:invalid",
            meter_id="meter-001",
            reading_kwh=-1.0,
        )
