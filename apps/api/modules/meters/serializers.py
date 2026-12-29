"""DRF serializers for Smart Meter Reading ingestion and queries."""

import uuid
from decimal import Decimal

from rest_framework import serializers

from modules.assets.models import Meter
from modules.meters.models import MeterReading


class MeterReadingIngestSerializer(serializers.Serializer):
    """Validates incoming meter reading payloads before publishing to Redpanda."""

    event_id = serializers.UUIDField(required=False, default=uuid.uuid4)
    meter_id = serializers.PrimaryKeyRelatedField(
        queryset=Meter.objects.all(),
        source="meter",
    )
    reading_timestamp = serializers.DateTimeField()
    energy_kwh = serializers.DecimalField(
        max_digits=12,
        decimal_places=4,
        min_value=Decimal("0"),
    )
    voltage_v = serializers.DecimalField(
        max_digits=7,
        decimal_places=2,
        min_value=Decimal("0"),
        required=False,
        allow_null=True,
    )
    current_a = serializers.DecimalField(
        max_digits=8,
        decimal_places=2,
        min_value=Decimal("0"),
        required=False,
        allow_null=True,
    )

    def to_event_payload(self) -> dict[str, object]:
        """Build the canonical Redpanda event payload for `meter.readings.v1`."""
        data = self.validated_data
        return {
            "event_id": str(data["event_id"]),
            "meter_id": data["meter"].id,
            "reading_timestamp": data["reading_timestamp"].isoformat(),
            "energy_kwh": str(data["energy_kwh"]),
            "voltage_v": str(data["voltage_v"]) if data.get("voltage_v") is not None else None,
            "current_a": str(data["current_a"]) if data.get("current_a") is not None else None,
        }


class MeterReadingSerializer(serializers.ModelSerializer):
    """Read serializer for stored MeterReading records."""

    meter_serial = serializers.CharField(source="meter.serial_number", read_only=True)

    class Meta:
        model = MeterReading
        fields = [
            "id",
            "meter",
            "meter_serial",
            "event_id",
            "reading_timestamp",
            "energy_kwh",
            "voltage_v",
            "current_a",
            "created_at",
        ]
        read_only_fields = fields
