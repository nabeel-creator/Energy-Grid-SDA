"""Django admin registration for Demand Response."""

from django.contrib import admin

from modules.demand_response.models import DemandResponseEvent, DemandResponseParticipation


@admin.register(DemandResponseEvent)
class DemandResponseEventAdmin(admin.ModelAdmin):
    list_display = (
        "title",
        "start_time",
        "end_time",
        "target_reduction_kw",
        "expected_reduction_kw",
        "actual_reduction_kw",
        "fairness_spread_pct",
        "status",
    )
    list_filter = ("status",)


@admin.register(DemandResponseParticipation)
class DemandResponseParticipationAdmin(admin.ModelAdmin):
    list_display = (
        "event",
        "customer",
        "eligible_flexible_load_kw",
        "requested_reduction_kw",
        "achieved_reduction_kw",
        "status",
    )
