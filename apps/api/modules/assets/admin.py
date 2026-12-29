"""Django admin registration for Grid Asset Management."""

from django.contrib import admin

from modules.assets.models import Customer, Feeder, Meter, Substation, Transformer


@admin.register(Substation)
class SubstationAdmin(admin.ModelAdmin):
    list_display = ("code", "name", "region", "capacity_mw", "status", "created_at")
    list_filter = ("status", "region")
    search_fields = ("code", "name", "region")


@admin.register(Feeder)
class FeederAdmin(admin.ModelAdmin):
    list_display = ("code", "name", "substation", "capacity_mw", "status", "created_at")
    list_filter = ("status", "substation")
    search_fields = ("code", "name", "substation__code")


@admin.register(Transformer)
class TransformerAdmin(admin.ModelAdmin):
    list_display = ("code", "name", "feeder", "rated_capacity_kva", "status", "created_at")
    list_filter = ("status", "feeder")
    search_fields = ("code", "name", "feeder__code")


@admin.register(Customer)
class CustomerAdmin(admin.ModelAdmin):
    list_display = (
        "customer_number",
        "display_name",
        "transformer",
        "customer_category",
        "status",
        "created_at",
    )
    list_filter = ("status", "customer_category")
    search_fields = ("customer_number", "display_name", "transformer__code")


@admin.register(Meter)
class MeterAdmin(admin.ModelAdmin):
    list_display = ("serial_number", "customer", "status", "installed_at", "created_at")
    list_filter = ("status",)
    search_fields = ("serial_number", "customer__customer_number", "customer__display_name")
