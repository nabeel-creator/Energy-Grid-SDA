"""Database processing logic for consumed meter reading events."""

import logging
from typing import Any

from django.db import IntegrityError, transaction
from rest_framework.exceptions import ValidationError

from modules.meters.models import MeterReading
from modules.meters.serializers import MeterReadingIngestSerializer

logger = logging.getLogger(__name__)


def process_meter_reading_event(payload: dict[str, Any]) -> tuple[MeterReading | None, bool]:
    """
    Validate and persist a single meter reading event in PostgreSQL.

    Returns:
        (reading, created):
            - (MeterReading, True) when newly stored.
            - (None, False) when skipped as a duplicate event_id.

    Raises:
        ValidationError: When payload fields or meter reference are invalid.
    """
    if "event_id" not in payload or not payload["event_id"]:
        raise ValidationError({"event_id": ["event_id is required."]})

    serializer = MeterReadingIngestSerializer(data=payload)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    try:
        with transaction.atomic():
            reading = MeterReading.objects.create(
                meter=data["meter"],
                event_id=data["event_id"],
                reading_timestamp=data["reading_timestamp"],
                energy_kwh=data["energy_kwh"],
                voltage_v=data.get("voltage_v"),
                current_a=data.get("current_a"),
            )
            return reading, True
    except IntegrityError:
        logger.info("Skipping duplicate meter reading event_id=%s", data["event_id"])
        return None, False
