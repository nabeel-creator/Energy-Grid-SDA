"""API views for Demand Response Events."""

from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from modules.demand_response.models import DemandResponseEvent
from modules.demand_response.serializers import DemandResponseEventSerializer
from modules.demand_response.services import (
    InsufficientFlexibleCapacityError,
    allocate_and_activate_dr_event,
)
from modules.identity.permissions import IsInternalGridUser


class DemandResponseEventListCreateView(generics.ListCreateAPIView):
    """GET/POST /api/demand-response/events/"""

    queryset = DemandResponseEvent.objects.prefetch_related("participations__customer").all()
    serializer_class = DemandResponseEventSerializer
    permission_classes = [IsInternalGridUser]


class DemandResponseEventDetailView(generics.RetrieveAPIView):
    """GET /api/demand-response/events/{id}/"""

    queryset = DemandResponseEvent.objects.prefetch_related("participations__customer")
    serializer_class = DemandResponseEventSerializer
    permission_classes = [IsInternalGridUser]


class DemandResponseEventActivateView(APIView):
    """POST /api/demand-response/events/{id}/activate/"""

    permission_classes = [IsInternalGridUser]

    def post(self, request: Request, pk: int) -> Response:
        get_object_or_404(DemandResponseEvent, pk=pk)
        try:
            event = allocate_and_activate_dr_event(event_id=pk)
        except (InsufficientFlexibleCapacityError, ValueError) as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(DemandResponseEventSerializer(event).data)
