"""Django admin registration for Grid Topology connections and switches."""

from django.contrib import admin

from modules.topology.models import GridConnection, GridSwitch


@admin.register(GridConnection)
class GridConnectionAdmin(admin.ModelAdmin):
    list_display = (
        "code",
        "source_node",
        "target_node",
        "capacity_mw",
        "status",
        "is_normally_open",
        "is_faulted",
        "is_switchable",
    )
    list_filter = ("status", "is_normally_open", "is_faulted", "is_switchable")
    search_fields = ("code", "source_node", "target_node")


@admin.register(GridSwitch)
class GridSwitchAdmin(admin.ModelAdmin):
    list_display = ("code", "name", "connection", "is_closed", "is_operable", "updated_at")
    list_filter = ("is_closed", "is_operable")
    search_fields = ("code", "name", "connection__code")
