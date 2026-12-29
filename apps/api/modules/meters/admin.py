"""Django admin registration for Smart Meter Readings."""

from django.contrib import admin

from modules.meters.models import MeterReading


@admin.register(MeterReading)
class MeterReadingAdmin(admin.ModelAdmin):
    list_display = (
        "meter",
        "reading_timestamp",
        "energy_kwh",
        "voltage_v",
        "current_a",
        "event_id",
        "created_at",
    )
    list_filter = ("meter",)
    search_fields = ("meter__serial_number", "event_id")
    readonly_fields = ("created_at",)
