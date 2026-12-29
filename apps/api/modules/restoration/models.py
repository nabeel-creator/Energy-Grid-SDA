"""Domain models for Capacity-Constrained Restoration Planning."""

from django.conf import settings
from django.db import models

from modules.assets.models import Transformer
from modules.outages.models import Outage
from modules.topology.models import GridConnection, GridSwitch


class RestorationAlgorithm(models.TextChoices):
    """Supported restoration planning algorithms."""

    GREEDY = "greedy", "Greedy Baseline"
    ORTOOLS = "ortools", "OR-Tools CP-SAT"


class RestorationPlanStatus(models.TextChoices):
    """Lifecycle status of a restoration plan."""

    DRAFT = "draft", "Draft"
    APPROVED = "approved", "Approved"
    EXECUTED = "executed", "Executed"
    REJECTED = "rejected", "Rejected"
    INFEASIBLE = "infeasible", "Infeasible"


class RestorationPlan(models.Model):
    """Calculated restoration plan for a confirmed grid outage."""

    outage = models.ForeignKey(
        Outage,
        on_delete=models.CASCADE,
        related_name="restoration_plans",
    )
    algorithm = models.CharField(
        max_length=16,
        choices=RestorationAlgorithm.choices,
        default=RestorationAlgorithm.ORTOOLS,
    )
    status = models.CharField(
        max_length=16,
        choices=RestorationPlanStatus.choices,
        default=RestorationPlanStatus.DRAFT,
    )
    restored_customers_count = models.PositiveIntegerField(default=0)
    restored_demand_kw = models.DecimalField(max_digits=12, decimal_places=4, default=0)
    switching_operations_count = models.PositiveIntegerField(default=0)
    capacity_utilization_pct = models.DecimalField(max_digits=6, decimal_places=2, default=0)
    capacity_violations = models.PositiveIntegerField(default=0)
    computation_time_ms = models.DecimalField(max_digits=10, decimal_places=3, default=0)
    approved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="approved_restoration_plans",
    )
    approved_at = models.DateTimeField(null=True, blank=True)
    executed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"Plan #{self.id} ({self.algorithm}) for Outage #{self.outage_id} [{self.status}]"


class RestorationPlanStep(models.Model):
    """Single load-group restoration action within a RestorationPlan."""

    plan = models.ForeignKey(
        RestorationPlan,
        on_delete=models.CASCADE,
        related_name="steps",
    )
    step_order = models.PositiveIntegerField()
    transformer = models.ForeignKey(Transformer, on_delete=models.PROTECT)
    connection = models.ForeignKey(GridConnection, on_delete=models.PROTECT)
    estimated_demand_kw = models.DecimalField(max_digits=12, decimal_places=4)
    customers_count = models.PositiveIntegerField()
    priority_score = models.PositiveIntegerField(default=1)

    class Meta:
        ordering = ["step_order"]


class SwitchingOrder(models.Model):
    """Switching instruction derived from a RestorationPlan."""

    plan = models.ForeignKey(
        RestorationPlan,
        on_delete=models.CASCADE,
        related_name="switching_orders",
    )
    switch = models.ForeignKey(GridSwitch, on_delete=models.PROTECT)
    action = models.CharField(max_length=16, default="close")
    sequence_number = models.PositiveIntegerField()
    safety_approved = models.BooleanField(default=False)
    safety_reason = models.TextField(blank=True)
    executed = models.BooleanField(default=False)
    executed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["sequence_number"]
