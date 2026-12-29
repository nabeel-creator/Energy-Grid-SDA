"""API views for simulated DER Management."""

from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from modules.der.models import DERDispatch, DERUnit
from modules.der.serializers import (
    DERDispatchRequestSerializer,
    DERDispatchSerializer,
    DERUnitSerializer,
)
from modules.der.services import DERSafetyError, execute_der_dispatch
from modules.identity.permissions import IsInternalGridUser


class DERUnitListCreateView(generics.ListCreateAPIView):
    """GET/POST /api/der/units/ - List or register simulated solar/battery DER units."""

    serializer_class = DERUnitSerializer
    permission_classes = [IsInternalGridUser]

    def get_queryset(self):
        qs = DERUnit.objects.select_related("feeder", "transformer").all()
        unit_type = self.request.query_params.get("unit_type")
        if unit_type:
            qs = qs.filter(unit_type=unit_type)
        return qs


class DERUnitDetailView(generics.RetrieveAPIView):
    """GET /api/der/units/{id}/ - Retrieve a single DER unit."""

    queryset = DERUnit.objects.select_related("feeder", "transformer")
    serializer_class = DERUnitSerializer
    permission_classes = [IsInternalGridUser]


class DERUnitDispatchView(APIView):
    """POST /api/der/units/{id}/dispatch/ - Validate and simulate a DER dispatch."""

    permission_classes = [IsInternalGridUser]

    def post(self, request: Request, pk: int) -> Response:
        unit = get_object_or_404(DERUnit, pk=pk)
        serializer = DERDispatchRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        try:
            dispatch = execute_der_dispatch(
                der_unit_id=unit.id,
                dispatch_type=data["dispatch_type"],
                requested_power_kw=data["requested_power_kw"],
                duration_hours=data["duration_hours"],
                simulated_weather=data["simulated_weather"],
                hour_of_day=data["hour_of_day"],
                actor=request.user,
            )
        except DERSafetyError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        return Response(DERDispatchSerializer(dispatch).data, status=status.HTTP_201_CREATED)


class DERDispatchListView(generics.ListAPIView):
    """GET /api/der/dispatches/ - List recent simulated DER dispatch records."""

    queryset = DERDispatch.objects.select_related("der_unit").all()
    serializer_class = DERDispatchSerializer
    permission_classes = [IsInternalGridUser]
