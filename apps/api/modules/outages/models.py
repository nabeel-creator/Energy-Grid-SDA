"""Domain models for Grid Outage Management and Affected Customer correlation."""

from django.core.exceptions import ValidationError
from django.db import models
from django.utils import timezone

from modules.assets.models import Customer, Feeder, Substation, Transformer
from modules.topology.models import GridConnection


class FaultType(models.TextChoices):
    """Types of simulated grid faults."""

    SUBSTATION_FAULT = "substation_fault", "Substation Fault"
    FEEDER_FAULT = "feeder_fault", "Feeder Fault"
    TRANSFORMER_FAULT = "transformer_fault", "Transformer Fault"
    CONNECTION_FAULT = "connection_fault", "Connection Fault"


class OutageSeverity(models.TextChoices):
    """Operational severity of a detected outage."""

    LOW = "low", "Low"
    MEDIUM = "medium", "Medium"
    HIGH = "high", "High"
    CRITICAL = "critical", "Critical"


class OutageStatus(models.TextChoices):
    """Lifecycle status of an outage."""

    DETECTED = "detected", "Detected"
    CONFIRMED = "confirmed", "Confirmed"
    RESTORATION_PLANNED = "restoration_planned", "Restoration Planned"
    RESOLVED = "resolved", "Resolved"


class Outage(models.Model):
    """Simulated grid outage linked to a faulted asset or connection."""

    fault_type = models.CharField(max_length=32, choices=FaultType.choices)
    severity = models.CharField(
        max_length=16,
        choices=OutageSeverity.choices,
        default=OutageSeverity.HIGH,
    )
    status = models.CharField(
        max_length=24,
        choices=OutageStatus.choices,
        default=OutageStatus.DETECTED,
    )
    substation = models.ForeignKey(
        Substation,
        null=True,
        blank=True,
        on_delete=models.PROTECT,
        related_name="outages",
    )
    feeder = models.ForeignKey(
        Feeder,
        null=True,
        blank=True,
        on_delete=models.PROTECT,
        related_name="outages",
    )
    transformer = models.ForeignKey(
        Transformer,
        null=True,
        blank=True,
        on_delete=models.PROTECT,
        related_name="outages",
    )
    connection = models.ForeignKey(
        GridConnection,
        null=True,
        blank=True,
        on_delete=models.PROTECT,
        related_name="outages",
    )
    detected_at = models.DateTimeField(default=timezone.now)
    description = models.TextField(blank=True)
    affected_customers_count = models.PositiveIntegerField(default=0)
    affected_region = models.CharField(max_length=80, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-detected_at", "-created_at"]

    def clean(self) -> None:
        targets = [self.substation_id, self.feeder_id, self.transformer_id, self.connection_id]
        if sum(1 for t in targets if t is not None) != 1:
            raise ValidationError(
                "An outage must reference exactly one target (substation, feeder, transformer, or connection)."
            )

    @property
    def target_label(self) -> str:
        if self.substation:
            return f"Substation {self.substation.code}"
        if self.feeder:
            return f"Feeder {self.feeder.code}"
        if self.transformer:
            return f"Transformer {self.transformer.code}"
        if self.connection:
            return f"Connection {self.connection.code}"
        return "Unassigned"

    def __str__(self) -> str:
        return f"Outage #{self.id} ({self.target_label} - {self.status})"


class OutageAffectedCustomer(models.Model):
    """Customer identified as de-energized due to an outage."""

    outage = models.ForeignKey(
        Outage,
        on_delete=models.CASCADE,
        related_name="affected_customers",
    )
    customer = models.ForeignKey(
        Customer,
        on_delete=models.PROTECT,
        related_name="outage_impacts",
    )

    class Meta:
        unique_together = ("outage", "customer")
        ordering = ["customer__customer_number"]

    def __str__(self) -> str:
        return f"Outage #{self.outage_id} -> {self.customer.customer_number}"
