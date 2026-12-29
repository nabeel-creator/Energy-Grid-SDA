"""API views for Tariffs and Customer Electricity Billing."""

from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from modules.assets.models import Customer
from modules.billing.models import Bill, Tariff
from modules.billing.serializers import (
    BillSerializer,
    GenerateBillRequestSerializer,
    TariffSerializer,
)
from modules.billing.services import generate_customer_bill
from modules.identity.permissions import IsInternalGridUser


class TariffListCreateView(generics.ListCreateAPIView):
    """GET/POST /api/tariffs/"""

    queryset = Tariff.objects.all()
    serializer_class = TariffSerializer
    permission_classes = [IsInternalGridUser]


class CustomerBillsListView(generics.ListAPIView):
    """GET /api/customers/{id}/bills/"""

    serializer_class = BillSerializer
    permission_classes = [IsInternalGridUser]

    def get_queryset(self):
        customer = get_object_or_404(Customer, pk=self.kwargs["pk"])
        return Bill.objects.select_related("customer", "tariff").filter(customer=customer)


class GenerateBillView(APIView):
    """POST /api/billing/generate/"""

    permission_classes = [IsInternalGridUser]

    def post(self, request: Request) -> Response:
        serializer = GenerateBillRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        bill, created = generate_customer_bill(
            customer_id=data["customer_id"].id,
            tariff_id=data["tariff_id"].id,
            period_start=data["billing_period_start"],
            period_end=data["billing_period_end"],
        )
        return Response(
            {
                "created": created,
                "bill": BillSerializer(bill).data,
            },
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )
