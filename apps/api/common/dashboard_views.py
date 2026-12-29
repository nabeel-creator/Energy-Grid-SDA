"""Dashboard summary and live dependency status API views."""

from typing import Any

from confluent_kafka.admin import AdminClient
from django.conf import settings
from django.db import DatabaseError, connection
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from modules.assets.models import (
    AssetStatus,
    Customer,
    Feeder,
    Meter,
    Substation,
    Transformer,
)
from modules.identity.permissions import IsInternalGridUser
from modules.meters.models import MeterReading
from modules.meters.serializers import MeterReadingSerializer


class DashboardSummaryView(APIView):
    """Return aggregate counts and recent meter readings for the Overview Dashboard."""

    permission_classes = [IsInternalGridUser]

    def get(self, request: Request) -> Response:
        recent_readings = MeterReading.objects.select_related("meter").all()[:10]
        return Response(
            {
                "simulation_mode": getattr(settings, "SIMULATION_MODE", "simulated"),
                "counts": {
                    "substations": Substation.objects.count(),
                    "feeders": Feeder.objects.count(),
                    "transformers": Transformer.objects.count(),
                    "customers": Customer.objects.count(),
                    "total_meters": Meter.objects.count(),
                    "active_meters": Meter.objects.filter(status=AssetStatus.ACTIVE).count(),
                    "total_readings": MeterReading.objects.count(),
                },
                "recent_readings": MeterReadingSerializer(recent_readings, many=True).data,
            }
        )


def _check_database() -> dict[str, Any]:
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
            cursor.fetchone()
        return {"status": "healthy", "detail": "PostgreSQL connection verified."}
    except DatabaseError as exc:
        return {"status": "unhealthy", "detail": str(exc)}


def _check_redpanda_and_consumer() -> tuple[dict[str, Any], dict[str, Any]]:
    try:
        admin = AdminClient({"bootstrap.servers": settings.REDPANDA_BROKERS})
        metadata = admin.list_topics(timeout=2.0)
        topic_exists = settings.METER_READINGS_TOPIC in metadata.topics
        redpanda_status = {
            "status": "healthy",
            "detail": (
                f"Broker reachable ({len(metadata.brokers)} broker(s)); "
                f"topic '{settings.METER_READINGS_TOPIC}' {'present' if topic_exists else 'not yet created'}."
            ),
        }
    except Exception as exc:
        msg = f"Broker unreachable: {exc}"
        return (
            {"status": "unhealthy", "detail": msg},
            {"status": "unhealthy", "detail": "Cannot verify consumer while Redpanda is unreachable."},
        )

    try:
        groups = admin.describe_consumer_groups(["meter-ingestion-consumer"], request_timeout=2.0)
        future = groups.get("meter-ingestion-consumer")
        group_desc = future.result(timeout=2.0) if future is not None else None
        if group_desc is not None and len(group_desc.members) > 0:
            consumer_status = {
                "status": "healthy",
                "detail": f"Active consumer group with {len(group_desc.members)} member(s).",
            }
        else:
            consumer_status = {
                "status": "degraded",
                "detail": "No active members in 'meter-ingestion-consumer' group.",
            }
    except Exception as exc:
        consumer_status = {
            "status": "unknown",
            "detail": f"Could not inspect consumer group: {exc}",
        }

    return redpanda_status, consumer_status


class SystemStatusView(APIView):
    """Verify live health of API, Database, Redpanda, and Meter Consumer."""

    permission_classes = [IsInternalGridUser]

    def get(self, request: Request) -> Response:
        db_status = _check_database()
        redpanda_status, consumer_status = _check_redpanda_and_consumer()
        return Response(
            {
                "simulation_mode": getattr(settings, "SIMULATION_MODE", "simulated"),
                "dependencies": {
                    "api": {
                        "status": "healthy",
                        "detail": "Django REST API is responding.",
                    },
                    "database": db_status,
                    "redpanda": redpanda_status,
                    "meter_consumer": consumer_status,
                },
            }
        )
