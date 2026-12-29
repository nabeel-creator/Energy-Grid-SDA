"""Domain models for Smart Meter Readings."""

from decimal import Decimal

from django.core.validators import MinValueValidator
from django.db import models

from modules.assets.models import Meter


class MeterReading(models.Model):
    """Time-series smart meter reading stored with UUID idempotency."""

    meter = models.ForeignKey(
        Meter,
        on_delete=models.PROTECT,
        related_name="readings",
    )
    event_id = models.UUIDField(unique=True)
    reading_timestamp = models.DateTimeField(db_index=True)
    energy_kwh = models.DecimalField(
        max_digits=12,
        decimal_places=4,
        validators=[MinValueValidator(Decimal("0.0000"))],
    )
    voltage_v = models.DecimalField(
        max_digits=7,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(Decimal("0.00"))],
    )
    current_a = models.DecimalField(
        max_digits=8,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(Decimal("0.00"))],
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-reading_timestamp", "-created_at"]

    def __str__(self) -> str:
        return f"{self.meter.serial_number} @ {self.reading_timestamp.isoformat()} ({self.energy_kwh} kWh)"
