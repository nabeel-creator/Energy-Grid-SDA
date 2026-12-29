"""API views for Smart Meter Reading ingestion and queries."""

from datetime import UTC, datetime, time

from django.db.models import QuerySet
from django.utils.dateparse import parse_date, parse_datetime
from rest_framework import generics, status
from rest_framework.request import Request
from rest_framework.response import Response

from modules.identity.permissions import IsInternalGridUser
from modules.meters.kafka import BrokerUnavailableError, publish_meter_reading_event
from modules.meters.models import MeterReading
from modules.meters.serializers import (
    MeterReadingIngestSerializer,
    MeterReadingSerializer,
)


class MeterReadingListCreateView(generics.ListAPIView):
    """
    GET  /api/meters/readings/ - Query stored meter readings with optional filters.
    POST /api/meters/readings/ - Validate and publish a meter reading event to Redpanda.
    """

    serializer_class = MeterReadingSerializer
    permission_classes = [IsInternalGridUser]

    def get_queryset(self) -> QuerySet[MeterReading]:
        queryset = MeterReading.objects.select_related("meter").all()
        meter_id = self.request.query_params.get("meter")
        date_from = self.request.query_params.get("date_from")
        date_to = self.request.query_params.get("date_to")

        if meter_id:
            queryset = queryset.filter(meter_id=meter_id)
        if date_from:
            parsed_dt = parse_datetime(date_from)
            if parsed_dt is not None:
                queryset = queryset.filter(reading_timestamp__gte=parsed_dt)
            else:
                parsed_d = parse_date(date_from)
                if parsed_d is not None:
                    queryset = queryset.filter(
                        reading_timestamp__gte=datetime.combine(parsed_d, time.min, tzinfo=UTC)
                    )
        if date_to:
            parsed_dt = parse_datetime(date_to)
            if parsed_dt is not None:
                queryset = queryset.filter(reading_timestamp__lte=parsed_dt)
            else:
                parsed_d = parse_date(date_to)
                if parsed_d is not None:
                    queryset = queryset.filter(
                        reading_timestamp__lte=datetime.combine(parsed_d, time.max, tzinfo=UTC)
                    )
        return queryset

    def post(self, request: Request) -> Response:
        serializer = MeterReadingIngestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        event_payload = serializer.to_event_payload()

        try:
            publish_meter_reading_event(event_payload)
        except BrokerUnavailableError as exc:
            return Response(
                {
                    "detail": "Event broker is unavailable. Reading was not accepted.",
                    "error": str(exc),
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        return Response(
            {
                "status": "accepted",
                "event_id": event_payload["event_id"],
                "meter_id": event_payload["meter_id"],
            },
            status=status.HTTP_202_ACCEPTED,
        )
