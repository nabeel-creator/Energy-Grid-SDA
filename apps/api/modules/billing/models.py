"""Domain models for Dynamic Tariffs and Customer Electricity Billing."""

from decimal import Decimal

from django.core.validators import MinValueValidator
from django.db import models

from modules.assets.models import Customer


class BillStatus(models.TextChoices):
    """Lifecycle status of a customer electricity bill."""

    ISSUED = "issued", "Issued"
    SUPERSEDED = "superseded", "Superseded"
    PAID = "paid", "Paid"


class Tariff(models.Model):
    """Electricity tariff definition with volumetric rate and fixed charge."""

    name = models.CharField(max_length=120, unique=True)
    rate_per_kwh = models.DecimalField(
        max_digits=8,
        decimal_places=4,
        validators=[MinValueValidator(Decimal("0.0000"))],
    )
    fixed_charge = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal("0.00"),
        validators=[MinValueValidator(Decimal("0.00"))],
    )
    effective_start_date = models.DateField()
    effective_end_date = models.DateField(null=True, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-effective_start_date", "name"]

    def __str__(self) -> str:
        return f"{self.name} (${self.rate_per_kwh}/kWh)"


class Bill(models.Model):
    """Versioned customer electricity bill computed from validated meter readings."""

    customer = models.ForeignKey(
        Customer,
        on_delete=models.PROTECT,
        related_name="bills",
    )
    tariff = models.ForeignKey(
        Tariff,
        on_delete=models.PROTECT,
        related_name="bills",
    )
    billing_period_start = models.DateField()
    billing_period_end = models.DateField()
    total_consumption_kwh = models.DecimalField(
        max_digits=12,
        decimal_places=4,
        default=Decimal("0.0000"),
    )
    energy_charge = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=Decimal("0.00"),
    )
    fixed_charge = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal("0.00"),
    )
    total_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=Decimal("0.00"),
    )
    revision_number = models.PositiveIntegerField(default=1)
    status = models.CharField(
        max_length=16,
        choices=BillStatus.choices,
        default=BillStatus.ISSUED,
    )
    generated_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("customer", "billing_period_start", "billing_period_end", "revision_number")
        ordering = ["-billing_period_end", "-revision_number"]

    def __str__(self) -> str:
        return (
            f"Bill {self.customer.customer_number} "
            f"({self.billing_period_start}..{self.billing_period_end}) rev {self.revision_number}"
        )
