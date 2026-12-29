"""AppConfig for demand_response module (Demand Response Programs)."""

from django.apps import AppConfig


class DemandResponseConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "modules.demand_response"
