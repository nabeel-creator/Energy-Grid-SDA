"""Django admin registration for Outage Management."""

from django.contrib import admin

from modules.outages.models import Outage, OutageAffectedCustomer


@admin.register(Outage)
class OutageAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "fault_type",
        "severity",
        "status",
        "affected_customers_count",
        "affected_region",
        "detected_at",
    )
    list_filter = ("status", "severity", "fault_type")


@admin.register(OutageAffectedCustomer)
class OutageAffectedCustomerAdmin(admin.ModelAdmin):
    list_display = ("outage", "customer")
