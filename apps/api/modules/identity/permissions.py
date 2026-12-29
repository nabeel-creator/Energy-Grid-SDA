"""Simple DRF permission classes based on Django Groups."""

from rest_framework.permissions import BasePermission
from rest_framework.request import Request
from rest_framework.views import APIView

from modules.identity.roles import INTERNAL_GRID_ROLES, ROLE_ADMINISTRATOR


class IsInternalGridUser(BasePermission):
    """Allow authenticated superusers or users belonging to an internal utility role."""

    message = "Internal grid management role required."

    def has_permission(self, request: Request, view: APIView) -> bool:
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if user.is_superuser:
            return True
        return user.groups.filter(name__in=INTERNAL_GRID_ROLES).exists()


class IsAdministrator(BasePermission):
    """Allow authenticated superusers or users in the Administrator group."""

    message = "Administrator role required."

    def has_permission(self, request: Request, view: APIView) -> bool:
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if user.is_superuser:
            return True
        return user.groups.filter(name=ROLE_ADMINISTRATOR).exists()
