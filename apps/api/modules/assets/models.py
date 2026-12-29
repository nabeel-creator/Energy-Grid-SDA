"""Domain models for Grid Asset Management (Substation -> Feeder -> Transformer -> Customer -> Meter)."""

from decimal import Decimal

from django.core.validators import MinValueValidator
from django.db import models
from django.utils import timezone


class AssetStatus(models.TextChoices):
    """Operational status choices shared across grid assets."""

    ACTIVE = "active", "Active"
    INACTIVE = "inactive", "Inactive"
    MAINTENANCE = "maintenance", "Maintenance"


class CustomerCategory(models.TextChoices):
    """Customer tariff/load profile categories (synthetic data only)."""

    RESIDENTIAL = "residential", "Residential"
    COMMERCIAL = "commercial", "Commercial"
    INDUSTRIAL = "industrial", "Industrial"


class Substation(models.Model):
    """Primary distribution substation node."""

    code = models.CharField(max_length=32, unique=True)
    name = models.CharField(max_length=120)
    region = models.CharField(max_length=80)
    capacity_mw = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.01"))],
    )
    status = models.CharField(
        max_length=20,
        choices=AssetStatus.choices,
        default=AssetStatus.ACTIVE,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["code"]

    def __str__(self) -> str:
        return f"{self.code} - {self.name}"


class Feeder(models.Model):
    """Distribution feeder line belonging to a Substation."""

    code = models.CharField(max_length=32, unique=True)
    name = models.CharField(max_length=120)
    substation = models.ForeignKey(
        Substation,
        on_delete=models.PROTECT,
        related_name="feeders",
    )
    capacity_mw = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.01"))],
    )
    status = models.CharField(
        max_length=20,
        choices=AssetStatus.choices,
        default=AssetStatus.ACTIVE,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["code"]

    def __str__(self) -> str:
        return f"{self.code} - {self.name}"


class Transformer(models.Model):
    """Distribution transformer connected to a Feeder."""

    code = models.CharField(max_length=32, unique=True)
    name = models.CharField(max_length=120)
    feeder = models.ForeignKey(
        Feeder,
        on_delete=models.PROTECT,
        related_name="transformers",
    )
    rated_capacity_kva = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.01"))],
    )
    status = models.CharField(
        max_length=20,
        choices=AssetStatus.choices,
        default=AssetStatus.ACTIVE,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["code"]

    def __str__(self) -> str:
        return f"{self.code} - {self.name}"


class Customer(models.Model):
    """Synthetic utility customer served by a Transformer."""

    customer_number = models.CharField(max_length=32, unique=True)
    display_name = models.CharField(max_length=120)
    transformer = models.ForeignKey(
        Transformer,
        on_delete=models.PROTECT,
        related_name="customers",
    )
    customer_category = models.CharField(
        max_length=20,
        choices=CustomerCategory.choices,
        default=CustomerCategory.RESIDENTIAL,
    )
    status = models.CharField(
        max_length=20,
        choices=AssetStatus.choices,
        default=AssetStatus.ACTIVE,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["customer_number"]

    def __str__(self) -> str:
        return f"{self.customer_number} - {self.display_name}"


class Meter(models.Model):
    """Smart meter assigned 1-to-1 to a synthetic Customer."""

    serial_number = models.CharField(max_length=64, unique=True)
    customer = models.OneToOneField(
        Customer,
        on_delete=models.PROTECT,
        related_name="meter",
    )
    status = models.CharField(
        max_length=20,
        choices=AssetStatus.choices,
        default=AssetStatus.ACTIVE,
    )
    installed_at = models.DateTimeField(default=timezone.now)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["serial_number"]

    def __str__(self) -> str:
        return self.serial_number
