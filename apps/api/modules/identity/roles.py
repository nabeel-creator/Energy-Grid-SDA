"""Logical user roles backed by Django Groups."""

from django.contrib.auth.models import Group

ROLE_ADMINISTRATOR = "Administrator"
ROLE_GRID_OPERATOR = "Grid Operator"
ROLE_GRID_PLANNER = "Grid Planner"
ROLE_FORECAST_ANALYST = "Forecast Analyst"
ROLE_DEMAND_RESPONSE_MANAGER = "Demand Response Manager"
ROLE_CUSTOMER = "Customer"

ALL_ROLES: tuple[str, ...] = (
    ROLE_ADMINISTRATOR,
    ROLE_GRID_OPERATOR,
    ROLE_GRID_PLANNER,
    ROLE_FORECAST_ANALYST,
    ROLE_DEMAND_RESPONSE_MANAGER,
    ROLE_CUSTOMER,
)

INTERNAL_GRID_ROLES: tuple[str, ...] = (
    ROLE_ADMINISTRATOR,
    ROLE_GRID_OPERATOR,
    ROLE_GRID_PLANNER,
    ROLE_FORECAST_ANALYST,
    ROLE_DEMAND_RESPONSE_MANAGER,
)


def ensure_roles_exist() -> list[str]:
    """Create all standard platform Django Groups if they do not already exist."""
    created: list[str] = []
    for role_name in ALL_ROLES:
        _, was_created = Group.objects.get_or_create(name=role_name)
        if was_created:
            created.append(role_name)
    return created
