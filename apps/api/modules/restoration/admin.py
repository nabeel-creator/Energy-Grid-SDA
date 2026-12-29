"""Django admin registration for Restoration Planning."""

from django.contrib import admin

from modules.restoration.models import RestorationPlan, RestorationPlanStep, SwitchingOrder


@admin.register(RestorationPlan)
class RestorationPlanAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "outage",
        "algorithm",
        "status",
        "restored_customers_count",
        "restored_demand_kw",
        "capacity_violations",
        "created_at",
    )
    list_filter = ("algorithm", "status")


@admin.register(RestorationPlanStep)
class RestorationPlanStepAdmin(admin.ModelAdmin):
    list_display = ("plan", "step_order", "transformer", "connection", "estimated_demand_kw")


@admin.register(SwitchingOrder)
class SwitchingOrderAdmin(admin.ModelAdmin):
    list_display = ("plan", "sequence_number", "switch", "action", "safety_approved", "executed")
