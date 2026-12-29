"""DRF serializers for Outage Management."""

from rest_framework import serializers

from modules.assets.models import Customer, Feeder, Substation, Transformer
from modules.outages.models import FaultType, Outage, OutageAffectedCustomer, OutageSeverity
from modules.topology.models import GridConnection


class OutageCreateSerializer(serializers.Serializer):
    """Validates outage creation requests targeting a single asset or connection."""

    fault_type = serializers.ChoiceField(choices=FaultType.choices, required=False)
    severity = serializers.ChoiceField(
        choices=OutageSeverity.choices,
        default=OutageSeverity.HIGH,
    )
    substation = serializers.PrimaryKeyRelatedField(
        queryset=Substation.objects.all(),
        required=False,
        allow_null=True,
    )
    feeder = serializers.PrimaryKeyRelatedField(
        queryset=Feeder.objects.all(),
        required=False,
        allow_null=True,
    )
    transformer = serializers.PrimaryKeyRelatedField(
        queryset=Transformer.objects.all(),
        required=False,
        allow_null=True,
    )
    connection = serializers.PrimaryKeyRelatedField(
        queryset=GridConnection.objects.all(),
        required=False,
        allow_null=True,
    )
    description = serializers.CharField(required=False, allow_blank=True, default="")

    def validate(self, attrs: dict[str, object]) -> dict[str, object]:
        targets = [
            attrs.get("substation"),
            attrs.get("feeder"),
            attrs.get("transformer"),
            attrs.get("connection"),
        ]
        if sum(1 for t in targets if t is not None) != 1:
            raise serializers.ValidationError(
                "Exactly one target (substation, feeder, transformer, or connection) must be specified."
            )
        return attrs


class OutageSerializer(serializers.ModelSerializer):
    """Read serializer for Outage records."""

    target_label = serializers.CharField(read_only=True)

    class Meta:
        model = Outage
        fields = [
            "id",
            "fault_type",
            "severity",
            "status",
            "substation",
            "feeder",
            "transformer",
            "connection",
            "target_label",
            "detected_at",
            "description",
            "affected_customers_count",
            "affected_region",
            "created_at",
            "updated_at",
        ]
        read_only_fields = fields


class AffectedCustomerSerializer(serializers.ModelSerializer):
    """Serializer for customers impacted by an outage."""

    customer_id = serializers.IntegerField(source="customer.id", read_only=True)
    customer_number = serializers.CharField(source="customer.customer_number", read_only=True)
    display_name = serializers.CharField(source="customer.display_name", read_only=True)
    customer_category = serializers.CharField(
        source="customer.customer_category", read_only=True
    )
    transformer_code = serializers.CharField(
        source="customer.transformer.code", read_only=True
    )

    class Meta:
        model = OutageAffectedCustomer
        fields = [
            "customer_id",
            "customer_number",
            "display_name",
            "customer_category",
            "transformer_code",
        ]
        read_only_fields = fields
        model_ref = Customer
