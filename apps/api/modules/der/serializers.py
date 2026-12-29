"""DRF serializers for DER Management."""

from decimal import Decimal

from rest_framework import serializers

from modules.der.models import (
    DERDispatch,
    DERDispatchType,
    DERUnit,
    DERUnitType,
    WeatherCondition,
)


class DERUnitSerializer(serializers.ModelSerializer):
    """Serializer for DERUnit CRUD operations."""

    connected_asset_label = serializers.CharField(read_only=True)

    class Meta:
        model = DERUnit
        fields = [
            "id",
            "name",
            "unit_type",
            "feeder",
            "transformer",
            "connected_asset_label",
            "rated_power_kw",
            "battery_capacity_kwh",
            "state_of_charge_kwh",
            "max_charge_kw",
            "max_discharge_kw",
            "status",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "connected_asset_label", "created_at", "updated_at"]

    def validate(self, attrs: dict[str, object]) -> dict[str, object]:
        unit_type = attrs.get("unit_type", getattr(self.instance, "unit_type", None))
        if unit_type == DERUnitType.BATTERY:
            cap = attrs.get(
                "battery_capacity_kwh",
                getattr(self.instance, "battery_capacity_kwh", None),
            )
            if cap is None or cap <= Decimal("0"):
                raise serializers.ValidationError(
                    {"battery_capacity_kwh": ["Battery units require positive battery_capacity_kwh."]}
                )
        return attrs


class DERDispatchRequestSerializer(serializers.Serializer):
    """Validates incoming simulated DER dispatch requests."""

    dispatch_type = serializers.ChoiceField(choices=DERDispatchType.choices)
    requested_power_kw = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        min_value=Decimal("0.01"),
    )
    duration_hours = serializers.DecimalField(
        max_digits=6,
        decimal_places=2,
        min_value=Decimal("0.01"),
        default=Decimal("1.00"),
    )
    simulated_weather = serializers.ChoiceField(
        choices=WeatherCondition.choices,
        default=WeatherCondition.CLEAR,
    )
    hour_of_day = serializers.IntegerField(min_value=0, max_value=23, default=12)


class DERDispatchSerializer(serializers.ModelSerializer):
    """Read serializer for DERDispatch history."""

    der_unit_name = serializers.CharField(source="der_unit.name", read_only=True)

    class Meta:
        model = DERDispatch
        fields = [
            "id",
            "der_unit",
            "der_unit_name",
            "dispatch_type",
            "requested_power_kw",
            "duration_hours",
            "simulated_energy_kwh",
            "simulated_weather",
            "status",
            "safety_reason",
            "timestamp",
        ]
        read_only_fields = fields
