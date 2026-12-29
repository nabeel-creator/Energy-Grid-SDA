"""DRF serializers for Demand Response Events and Participations."""

from rest_framework import serializers

from modules.demand_response.models import DemandResponseEvent, DemandResponseParticipation


class DemandResponseParticipationSerializer(serializers.ModelSerializer):
    customer_number = serializers.CharField(source="customer.customer_number", read_only=True)
    display_name = serializers.CharField(source="customer.display_name", read_only=True)
    customer_category = serializers.CharField(
        source="customer.customer_category", read_only=True
    )

    class Meta:
        model = DemandResponseParticipation
        fields = [
            "id",
            "customer",
            "customer_number",
            "display_name",
            "customer_category",
            "eligible_flexible_load_kw",
            "requested_reduction_kw",
            "achieved_reduction_kw",
            "status",
        ]
        read_only_fields = fields


class DemandResponseEventSerializer(serializers.ModelSerializer):
    participations = DemandResponseParticipationSerializer(many=True, read_only=True)

    class Meta:
        model = DemandResponseEvent
        fields = [
            "id",
            "title",
            "start_time",
            "end_time",
            "target_reduction_kw",
            "status",
            "baseline_demand_kw",
            "expected_reduction_kw",
            "actual_reduction_kw",
            "fairness_spread_pct",
            "created_at",
            "participations",
        ]
        read_only_fields = [
            "id",
            "status",
            "baseline_demand_kw",
            "expected_reduction_kw",
            "actual_reduction_kw",
            "fairness_spread_pct",
            "created_at",
            "participations",
        ]

    def validate(self, attrs: dict[str, object]) -> dict[str, object]:
        start = attrs.get("start_time")
        end = attrs.get("end_time")
        if start and end and end <= start:  # type: ignore[operator]
            raise serializers.ValidationError(
                {"end_time": ["end_time must be after start_time."]}
            )
        return attrs
