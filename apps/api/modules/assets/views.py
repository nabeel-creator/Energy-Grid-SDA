"""API ViewSets for Grid Asset Management."""

from django.db.models import Q, QuerySet
from django.db.models.deletion import ProtectedError
from rest_framework import status, viewsets
from rest_framework.request import Request
from rest_framework.response import Response

from modules.assets.models import Customer, Feeder, Meter, Substation, Transformer
from modules.assets.serializers import (
    CustomerSerializer,
    FeederSerializer,
    MeterSerializer,
    SubstationSerializer,
    TransformerSerializer,
)
from modules.identity.permissions import IsInternalGridUser


class ProtectedDeleteMixin:
    """Return HTTP 409 Conflict when deleting an asset referenced by child records."""

    def destroy(self, request: Request, *args: object, **kwargs: object) -> Response:
        instance = self.get_object()  # type: ignore[attr-defined]
        try:
            instance.delete()
        except ProtectedError:
            return Response(
                {
                    "detail": (
                        "Cannot delete this asset because dependent child records still reference it."
                    )
                },
                status=status.HTTP_409_CONFLICT,
            )
        return Response(status=status.HTTP_204_NO_CONTENT)


class SubstationViewSet(ProtectedDeleteMixin, viewsets.ModelViewSet):
    """CRUD ViewSet for Substations."""

    serializer_class = SubstationSerializer
    permission_classes = [IsInternalGridUser]

    def get_queryset(self) -> QuerySet[Substation]:
        queryset = Substation.objects.all()
        asset_status = self.request.query_params.get("status")
        region = self.request.query_params.get("region")
        search = self.request.query_params.get("search")
        if asset_status:
            queryset = queryset.filter(status=asset_status)
        if region:
            queryset = queryset.filter(region__iexact=region)
        if search:
            queryset = queryset.filter(
                Q(code__icontains=search) | Q(name__icontains=search) | Q(region__icontains=search)
            )
        return queryset


class FeederViewSet(ProtectedDeleteMixin, viewsets.ModelViewSet):
    """CRUD ViewSet for Feeders."""

    serializer_class = FeederSerializer
    permission_classes = [IsInternalGridUser]

    def get_queryset(self) -> QuerySet[Feeder]:
        queryset = Feeder.objects.select_related("substation").all()
        asset_status = self.request.query_params.get("status")
        substation_id = self.request.query_params.get("substation")
        search = self.request.query_params.get("search")
        if asset_status:
            queryset = queryset.filter(status=asset_status)
        if substation_id:
            queryset = queryset.filter(substation_id=substation_id)
        if search:
            queryset = queryset.filter(Q(code__icontains=search) | Q(name__icontains=search))
        return queryset


class TransformerViewSet(ProtectedDeleteMixin, viewsets.ModelViewSet):
    """CRUD ViewSet for Transformers."""

    serializer_class = TransformerSerializer
    permission_classes = [IsInternalGridUser]

    def get_queryset(self) -> QuerySet[Transformer]:
        queryset = Transformer.objects.select_related("feeder").all()
        asset_status = self.request.query_params.get("status")
        feeder_id = self.request.query_params.get("feeder")
        search = self.request.query_params.get("search")
        if asset_status:
            queryset = queryset.filter(status=asset_status)
        if feeder_id:
            queryset = queryset.filter(feeder_id=feeder_id)
        if search:
            queryset = queryset.filter(Q(code__icontains=search) | Q(name__icontains=search))
        return queryset


class CustomerViewSet(ProtectedDeleteMixin, viewsets.ModelViewSet):
    """CRUD ViewSet for synthetic Customers."""

    serializer_class = CustomerSerializer
    permission_classes = [IsInternalGridUser]

    def get_queryset(self) -> QuerySet[Customer]:
        queryset = Customer.objects.select_related("transformer").all()
        asset_status = self.request.query_params.get("status")
        transformer_id = self.request.query_params.get("transformer")
        category = self.request.query_params.get("customer_category")
        search = self.request.query_params.get("search")
        if asset_status:
            queryset = queryset.filter(status=asset_status)
        if transformer_id:
            queryset = queryset.filter(transformer_id=transformer_id)
        if category:
            queryset = queryset.filter(customer_category=category)
        if search:
            queryset = queryset.filter(
                Q(customer_number__icontains=search) | Q(display_name__icontains=search)
            )
        return queryset


class MeterViewSet(ProtectedDeleteMixin, viewsets.ModelViewSet):
    """CRUD ViewSet for smart Meters."""

    serializer_class = MeterSerializer
    permission_classes = [IsInternalGridUser]

    def get_queryset(self) -> QuerySet[Meter]:
        queryset = Meter.objects.select_related("customer").all()
        asset_status = self.request.query_params.get("status")
        customer_id = self.request.query_params.get("customer")
        search = self.request.query_params.get("search")
        if asset_status:
            queryset = queryset.filter(status=asset_status)
        if customer_id:
            queryset = queryset.filter(customer_id=customer_id)
        if search:
            queryset = queryset.filter(
                Q(serial_number__icontains=search)
                | Q(customer__customer_number__icontains=search)
                | Q(customer__display_name__icontains=search)
            )
        return queryset
