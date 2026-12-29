"""Django admin registration for Control Audit Logs."""

from django.contrib import admin

from modules.audit.models import ControlAuditLog


@admin.register(ControlAuditLog)
class ControlAuditLogAdmin(admin.ModelAdmin):
    list_display = ("created_at", "operation_type", "target_reference", "decision", "actor")
    list_filter = ("operation_type", "decision")
    search_fields = ("target_reference", "reason")
    readonly_fields = (
        "operation_type",
        "target_reference",
        "proposed_payload",
        "decision",
        "reason",
        "actor",
        "created_at",
    )
