"""Django admin registration for DER Management."""

from django.contrib import admin

from modules.der.models import DERDispatch, DERUnit


@admin.register(DERUnit)
class DERUnitAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "unit_type",
        "rated_power_kw",
        "battery_capacity_kwh",
        "state_of_charge_kwh",
        "status",
    )
    list_filter = ("unit_type", "status")
    search_fields = ("name",)


@admin.register(DERDispatch)
class DERDispatchAdmin(admin.ModelAdmin):
    list_display = (
        "der_unit",
        "dispatch_type",
        "requested_power_kw",
        "duration_hours",
        "simulated_energy_kwh",
        "status",
        "timestamp",
    )
    list_filter = ("dispatch_type", "status")
