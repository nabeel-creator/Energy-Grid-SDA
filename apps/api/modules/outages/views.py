"""API views for Outage Management."""

from rest_framework import generics, status
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from modules.identity.permissions import IsInternalGridUser
from modules.outages.models import Outage, OutageAffectedCustomer
from modules.outages.serializers import (
    AffectedCustomerSerializer,
    OutageCreateSerializer,
    OutageSerializer,
)
from modules.outages.services import (
    DuplicateOutageError,
    UnavailableAssetError,
    infer_fault_type,
    report_and_correlate_outage,
)


class OutageListCreateView(generics.ListAPIView):
    """
    GET  /api/outages/ - List outages with optional status filtering.
    POST /api/outages/ - Report a simulated fault and correlate affected customers.
    """

    serializer_class = OutageSerializer
    permission_classes = [IsInternalGridUser]

    def get_queryset(self):
        qs = Outage.objects.select_related(
            "substation", "feeder", "transformer", "connection"
        ).all()
        outage_status = self.request.query_params.get("status")
        if outage_status:
            qs = qs.filter(status=outage_status)
        return qs

    def post(self, request: Request) -> Response:
        serializer = OutageCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        sub = data.get("substation")
        fdr = data.get("feeder")
        trf = data.get("transformer")
        conn = data.get("connection")

        fault_type = data.get("fault_type") or infer_fault_type(
            substation_id=sub.id if sub else None,
            feeder_id=fdr.id if fdr else None,
            transformer_id=trf.id if trf else None,
            connection_id=conn.id if conn else None,
        )

        try:
            outage = report_and_correlate_outage(
                fault_type=fault_type,
                severity=data["severity"],
                substation_id=sub.id if sub else None,
                feeder_id=fdr.id if fdr else None,
                transformer_id=trf.id if trf else None,
                connection_id=conn.id if conn else None,
                description=data.get("description", ""),
            )
        except DuplicateOutageError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_409_CONFLICT)
        except UnavailableAssetError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        return Response(OutageSerializer(outage).data, status=status.HTTP_201_CREATED)


class OutageDetailView(generics.RetrieveAPIView):
    """GET /api/outages/{id}/ - Retrieve a single outage."""

    queryset = Outage.objects.select_related("substation", "feeder", "transformer", "connection")
    serializer_class = OutageSerializer
    permission_classes = [IsInternalGridUser]


class OutageAffectedCustomersView(APIView):
    """GET /api/outages/{id}/affected-customers/ - List customers impacted by an outage."""

    permission_classes = [IsInternalGridUser]

    def get(self, request: Request, pk: int) -> Response:
        outage = generics.get_object_or_404(Outage, pk=pk)
        affected = OutageAffectedCustomer.objects.select_related(
            "customer__transformer"
        ).filter(outage=outage)
        return Response(
            {
                "outage_id": outage.id,
                "affected_customers_count": outage.affected_customers_count,
                "customers": AffectedCustomerSerializer(affected, many=True).data,
            }
        )
