"""AppConfig for billing module (Tariff and Electricity Billing)."""

from django.apps import AppConfig


class BillingConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "modules.billing"
