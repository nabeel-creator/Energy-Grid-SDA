"""DRF serializers for Capacity-Constrained Restoration Planning."""

from rest_framework import serializers

from modules.restoration.models import (
    RestorationPlan,
    RestorationPlanStep,
    SwitchingOrder,
)


class GenerateRestorationPlanSerializer(serializers.Serializer):
    """Validates parameters for restoration plan generation."""

    algorithm = serializers.ChoiceField(
        choices=[("both", "Both"), ("greedy", "Greedy"), ("ortools", "OR-Tools")],
        default="both",
    )
    max_switches = serializers.IntegerField(min_value=1, max_value=50, default=10)


class RestorationPlanStepSerializer(serializers.ModelSerializer):
    transformer_code = serializers.CharField(source="transformer.code", read_only=True)
    connection_code = serializers.CharField(source="connection.code", read_only=True)

    class Meta:
        model = RestorationPlanStep
        fields = [
            "id",
            "step_order",
            "transformer",
            "transformer_code",
            "connection",
            "connection_code",
            "estimated_demand_kw",
            "customers_count",
            "priority_score",
        ]


class SwitchingOrderSerializer(serializers.ModelSerializer):
    switch_code = serializers.CharField(source="switch.code", read_only=True)

    class Meta:
        model = SwitchingOrder
        fields = [
            "id",
            "switch",
            "switch_code",
            "action",
            "sequence_number",
            "safety_approved",
            "safety_reason",
            "executed",
            "executed_at",
        ]


class RestorationPlanSerializer(serializers.ModelSerializer):
    steps = RestorationPlanStepSerializer(many=True, read_only=True)
    switching_orders = SwitchingOrderSerializer(many=True, read_only=True)

    class Meta:
        model = RestorationPlan
        fields = [
            "id",
            "outage",
            "algorithm",
            "status",
            "restored_customers_count",
            "restored_demand_kw",
            "switching_operations_count",
            "capacity_utilization_pct",
            "capacity_violations",
            "computation_time_ms",
            "approved_at",
            "executed_at",
            "created_at",
            "steps",
            "switching_orders",
        ]
        read_only_fields = fields
