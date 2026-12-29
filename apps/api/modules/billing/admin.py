"""Django admin registration for Tariffs and Billing."""

from django.contrib import admin

from modules.billing.models import Bill, Tariff


@admin.register(Tariff)
class TariffAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "rate_per_kwh",
        "fixed_charge",
        "effective_start_date",
        "effective_end_date",
        "is_active",
    )
    list_filter = ("is_active",)


@admin.register(Bill)
class BillAdmin(admin.ModelAdmin):
    list_display = (
        "customer",
        "tariff",
        "billing_period_start",
        "billing_period_end",
        "total_consumption_kwh",
        "total_amount",
        "revision_number",
        "status",
    )
    list_filter = ("status", "tariff")
