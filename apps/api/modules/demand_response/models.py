"""Domain models for Demand Response Events and Customer Participation."""

from decimal import Decimal

from django.core.validators import MinValueValidator
from django.db import models

from modules.assets.models import Customer


class DemandResponseStatus(models.TextChoices):
    """Lifecycle status of a Demand Response event."""

    SCHEDULED = "scheduled", "Scheduled"
    ACTIVE = "active", "Active"
    COMPLETED = "completed", "Completed"
    CANCELLED = "cancelled", "Cancelled"


class ParticipationStatus(models.TextChoices):
    """Customer participation status in a Demand Response event."""

    ENROLLED = "enrolled", "Enrolled"
    ALLOCATED = "allocated", "Allocated"
    COMPLETED = "completed", "Completed"
    DECLINED = "declined", "Declined"


class DemandResponseEvent(models.Model):
    """Simulated peak-shaving or load-reduction Demand Response event."""

    title = models.CharField(max_length=160)
    start_time = models.DateTimeField()
    end_time = models.DateTimeField()
    target_reduction_kw = models.DecimalField(
        max_digits=12,
        decimal_places=4,
        validators=[MinValueValidator(Decimal("0.01"))],
    )
    status = models.CharField(
        max_length=20,
        choices=DemandResponseStatus.choices,
        default=DemandResponseStatus.SCHEDULED,
    )
    baseline_demand_kw = models.DecimalField(
        max_digits=12, decimal_places=4, default=Decimal("0.0000")
    )
    expected_reduction_kw = models.DecimalField(
        max_digits=12, decimal_places=4, default=Decimal("0.0000")
    )
    actual_reduction_kw = models.DecimalField(
        max_digits=12, decimal_places=4, default=Decimal("0.0000")
    )
    fairness_spread_pct = models.DecimalField(
        max_digits=6, decimal_places=2, default=Decimal("0.00")
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-start_time", "-created_at"]

    def __str__(self) -> str:
        return f"{self.title} ({self.target_reduction_kw} kW, {self.status})"


class DemandResponseParticipation(models.Model):
    """Tracks a customer's flexible load allocation and reduction in a DR event."""

    event = models.ForeignKey(
        DemandResponseEvent,
        on_delete=models.CASCADE,
        related_name="participations",
    )
    customer = models.ForeignKey(
        Customer,
        on_delete=models.PROTECT,
        related_name="dr_participations",
    )
    eligible_flexible_load_kw = models.DecimalField(
        max_digits=10,
        decimal_places=4,
        validators=[MinValueValidator(Decimal("0.0000"))],
    )
    requested_reduction_kw = models.DecimalField(
        max_digits=10,
        decimal_places=4,
        default=Decimal("0.0000"),
    )
    achieved_reduction_kw = models.DecimalField(
        max_digits=10,
        decimal_places=4,
        default=Decimal("0.0000"),
    )
    status = models.CharField(
        max_length=20,
        choices=ParticipationStatus.choices,
        default=ParticipationStatus.ENROLLED,
    )

    class Meta:
        unique_together = ("event", "customer")
        ordering = ["customer__customer_number"]

    def __str__(self) -> str:
        return f"DR #{self.event_id} -> {self.customer.customer_number}"
