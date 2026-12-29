"""Shared API views including health check."""

from django.conf import settings
from rest_framework import status
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView


class HealthCheckView(APIView):
    """Lightweight readiness and simulation-boundary check endpoint."""

    authentication_classes: list = []
    permission_classes: list = []

    def get(self, request: Request) -> Response:
        return Response(
            {
                "status": "ok",
                "service": "national-energy-grid-api",
                "simulation_mode": getattr(settings, "SIMULATION_MODE", "simulated"),
            },
            status=status.HTTP_200_OK,
        )
