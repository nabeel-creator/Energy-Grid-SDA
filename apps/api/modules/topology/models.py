"""Topology extension models for alternative feeder connections and switching links."""

from decimal import Decimal

from django.core.validators import MinValueValidator
from django.db import models

from modules.assets.models import AssetStatus


class GridConnection(models.Model):
    """
    Represents a switchable or tie connection between two grid nodes
    (e.g., feeder-to-feeder or feeder-to-transformer).
    """

    code = models.CharField(max_length=32, unique=True)
    source_node = models.CharField(max_length=64)
    target_node = models.CharField(max_length=64)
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
    is_normally_open = models.BooleanField(default=True)
    is_faulted = models.BooleanField(default=False)
    is_switchable = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["code"]

    def __str__(self) -> str:
        return f"{self.code} ({self.source_node} <-> {self.target_node})"


class GridSwitch(models.Model):
    """Controllable switch attached to a GridConnection."""

    code = models.CharField(max_length=32, unique=True)
    name = models.CharField(max_length=120)
    connection = models.OneToOneField(
        GridConnection,
        on_delete=models.CASCADE,
        related_name="switch",
    )
    is_closed = models.BooleanField(default=False)
    is_operable = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["code"]

    def __str__(self) -> str:
        state = "CLOSED" if self.is_closed else "OPEN"
        return f"{self.code} [{state}]"
