"""Audit log models for simulated control and safety validation decisions."""

from django.conf import settings
from django.db import models


class ControlOperationType(models.TextChoices):
    """Supported simulated control operations."""

    SWITCHING = "switching", "Grid Switching"
    DER_DISPATCH = "der_dispatch", "DER Dispatch"


class SafetyDecisionStatus(models.TextChoices):
    """Decision outcome from the independent safety validator."""

    APPROVED = "approved", "Approved"
    REJECTED = "rejected", "Rejected"


class ControlAuditLog(models.Model):
    """Immutable audit record of every independent safety validation decision."""

    operation_type = models.CharField(max_length=32, choices=ControlOperationType.choices)
    target_reference = models.CharField(max_length=120)
    proposed_payload = models.JSONField(default=dict)
    decision = models.CharField(max_length=16, choices=SafetyDecisionStatus.choices)
    reason = models.TextField()
    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="control_audit_logs",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"[{self.decision.upper()}] {self.operation_type} -> {self.target_reference}"
