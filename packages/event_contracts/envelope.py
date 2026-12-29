"""Versioned Pydantic event contracts for Redpanda/Kafka topics."""

from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field


class EventEnvelope(BaseModel):
    """Standard versioned event envelope for idempotent message processing."""

    event_id: UUID
    event_type: str
    schema_version: str = Field(default="1.0.0")
    occurred_at: datetime
    idempotency_key: str
    is_correction: bool = Field(
        default=False,
        description="Distinguishes late/corrected readings from duplicate deliveries.",
    )


class MeterReadingEventV1(EventEnvelope):
    """Contract placeholder for synthetic smart meter reading events (v1)."""

    event_type: Literal["meter.reading.ingested"] = "meter.reading.ingested"
    meter_id: str
    reading_kwh: float = Field(ge=0.0)
    voltage_v: float | None = Field(default=None, ge=0.0)
    is_simulated: Literal[True] = True
