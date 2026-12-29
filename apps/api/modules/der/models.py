"""Domain models for simulated Distributed Energy Resources (Solar & Battery)."""

from decimal import Decimal

from django.core.validators import MinValueValidator
from django.db import models

from modules.assets.models import AssetStatus, Feeder, Transformer


class DERUnitType(models.TextChoices):
    """Supported distributed energy resource types."""

    SOLAR = "solar", "Solar PV"
    BATTERY = "battery", "Battery Storage"


class DERDispatchType(models.TextChoices):
    """Supported simulated DER dispatch actions."""

    SOLAR_GENERATION = "solar_generation", "Solar Generation"
    CHARGE = "charge", "Battery Charge"
    DISCHARGE = "discharge", "Battery Discharge"


class DERDispatchStatus(models.TextChoices):
    """Outcome status of a DER dispatch request."""

    EXECUTED = "executed", "Executed"
    REJECTED = "rejected", "Rejected"


class WeatherCondition(models.TextChoices):
    """Simulated weather conditions affecting solar output."""

    CLEAR = "clear", "Clear Sky"
    PARTLY_CLOUDY = "partly_cloudy", "Partly Cloudy"
    OVERCAST = "overcast", "Overcast"


class DERUnit(models.Model):
    """Simulated solar PV or battery storage unit connected to a feeder or transformer."""

    name = models.CharField(max_length=120, unique=True)
    unit_type = models.CharField(max_length=16, choices=DERUnitType.choices)
    feeder = models.ForeignKey(
        Feeder,
        null=True,
        blank=True,
        on_delete=models.PROTECT,
        related_name="der_units",
    )
    transformer = models.ForeignKey(
        Transformer,
        null=True,
        blank=True,
        on_delete=models.PROTECT,
        related_name="der_units",
    )
    rated_power_kw = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.01"))],
    )
    battery_capacity_kwh = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(Decimal("0.00"))],
    )
    state_of_charge_kwh = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=Decimal("0.00"),
        validators=[MinValueValidator(Decimal("0.00"))],
    )
    max_charge_kw = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(Decimal("0.00"))],
    )
    max_discharge_kw = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(Decimal("0.00"))],
    )
    status = models.CharField(
        max_length=20,
        choices=AssetStatus.choices,
        default=AssetStatus.ACTIVE,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]

    @property
    def connected_asset_label(self) -> str:
        if self.transformer:
            return f"Transformer {self.transformer.code}"
        if self.feeder:
            return f"Feeder {self.feeder.code}"
        return "Unassigned"

    def __str__(self) -> str:
        return f"{self.name} ({self.unit_type})"


class DERDispatch(models.Model):
    """Recorded simulated dispatch event for a DERUnit."""

    der_unit = models.ForeignKey(
        DERUnit,
        on_delete=models.CASCADE,
        related_name="dispatches",
    )
    dispatch_type = models.CharField(max_length=24, choices=DERDispatchType.choices)
    requested_power_kw = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.00"))],
    )
    duration_hours = models.DecimalField(
        max_digits=6,
        decimal_places=2,
        default=Decimal("1.00"),
        validators=[MinValueValidator(Decimal("0.01"))],
    )
    simulated_energy_kwh = models.DecimalField(
        max_digits=12,
        decimal_places=4,
        default=Decimal("0.0000"),
    )
    simulated_weather = models.CharField(
        max_length=24,
        choices=WeatherCondition.choices,
        default=WeatherCondition.CLEAR,
    )
    status = models.CharField(
        max_length=16,
        choices=DERDispatchStatus.choices,
        default=DERDispatchStatus.EXECUTED,
    )
    safety_reason = models.TextField(blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-timestamp"]

    def __str__(self) -> str:
        return f"{self.der_unit.name} {self.dispatch_type} ({self.status})"
