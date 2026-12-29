"""DRF serializers for Grid Asset Management."""

from rest_framework import serializers

from modules.assets.models import Customer, Feeder, Meter, Substation, Transformer


class SubstationSerializer(serializers.ModelSerializer):
    """Serializer for Substation CRUD operations."""

    class Meta:
        model = Substation
        fields = [
            "id",
            "code",
            "name",
            "region",
            "capacity_mw",
            "status",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


class FeederSerializer(serializers.ModelSerializer):
    """Serializer for Feeder CRUD operations."""

    substation_code = serializers.CharField(source="substation.code", read_only=True)

    class Meta:
        model = Feeder
        fields = [
            "id",
            "code",
            "name",
            "substation",
            "substation_code",
            "capacity_mw",
            "status",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "substation_code", "created_at", "updated_at"]


class TransformerSerializer(serializers.ModelSerializer):
    """Serializer for Transformer CRUD operations."""

    feeder_code = serializers.CharField(source="feeder.code", read_only=True)

    class Meta:
        model = Transformer
        fields = [
            "id",
            "code",
            "name",
            "feeder",
            "feeder_code",
            "rated_capacity_kva",
            "status",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "feeder_code", "created_at", "updated_at"]


class CustomerSerializer(serializers.ModelSerializer):
    """Serializer for synthetic Customer CRUD operations."""

    transformer_code = serializers.CharField(source="transformer.code", read_only=True)

    class Meta:
        model = Customer
        fields = [
            "id",
            "customer_number",
            "display_name",
            "transformer",
            "transformer_code",
            "customer_category",
            "status",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "transformer_code", "created_at", "updated_at"]


class MeterSerializer(serializers.ModelSerializer):
    """Serializer for smart Meter CRUD operations."""

    customer_number = serializers.CharField(source="customer.customer_number", read_only=True)
    customer_name = serializers.CharField(source="customer.display_name", read_only=True)

    class Meta:
        model = Meter
        fields = [
            "id",
            "serial_number",
            "customer",
            "customer_number",
            "customer_name",
            "status",
            "installed_at",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "customer_number",
            "customer_name",
            "created_at",
            "updated_at",
        ]
