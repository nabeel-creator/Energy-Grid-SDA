"""DRF serializers for Tariffs and Billing."""

from rest_framework import serializers

from modules.assets.models import Customer
from modules.billing.models import Bill, Tariff


class TariffSerializer(serializers.ModelSerializer):
    class Meta:
        model = Tariff
        fields = [
            "id",
            "name",
            "rate_per_kwh",
            "fixed_charge",
            "effective_start_date",
            "effective_end_date",
            "is_active",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]


class BillSerializer(serializers.ModelSerializer):
    customer_number = serializers.CharField(source="customer.customer_number", read_only=True)
    tariff_name = serializers.CharField(source="tariff.name", read_only=True)

    class Meta:
        model = Bill
        fields = [
            "id",
            "customer",
            "customer_number",
            "tariff",
            "tariff_name",
            "billing_period_start",
            "billing_period_end",
            "total_consumption_kwh",
            "energy_charge",
            "fixed_charge",
            "total_amount",
            "revision_number",
            "status",
            "generated_at",
        ]
        read_only_fields = fields


class GenerateBillRequestSerializer(serializers.Serializer):
    customer_id = serializers.PrimaryKeyRelatedField(queryset=Customer.objects.all())
    tariff_id = serializers.PrimaryKeyRelatedField(queryset=Tariff.objects.all())
    billing_period_start = serializers.DateField()
    billing_period_end = serializers.DateField()

    def validate(self, attrs: dict[str, object]) -> dict[str, object]:
        if attrs["billing_period_end"] < attrs["billing_period_start"]:  # type: ignore[operator]
            raise serializers.ValidationError(
                {"billing_period_end": ["billing_period_end must be >= billing_period_start."]}
            )
        return attrs
