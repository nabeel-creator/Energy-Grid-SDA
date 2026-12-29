"""DRF serializers for Load Forecasting."""

from rest_framework import serializers

from modules.assets.models import Feeder
from modules.forecasting.models import ForecastEvaluation, ForecastScope, LoadForecast


class ForecastGenerateSerializer(serializers.Serializer):
    """Validates parameters for generating a load forecast."""

    target_scope = serializers.ChoiceField(
        choices=ForecastScope.choices,
        default=ForecastScope.GRID,
    )
    feeder_id = serializers.PrimaryKeyRelatedField(
        queryset=Feeder.objects.all(),
        required=False,
        allow_null=True,
    )
    horizon_hours = serializers.IntegerField(min_value=1, max_value=72, default=24)

    def validate(self, attrs: dict[str, object]) -> dict[str, object]:
        if attrs.get("target_scope") == ForecastScope.FEEDER and not attrs.get("feeder_id"):
            raise serializers.ValidationError(
                {"feeder_id": ["feeder_id is required when target_scope is 'feeder'."]}
            )
        return attrs


class LoadForecastSerializer(serializers.ModelSerializer):
    """Serializer for stored LoadForecast records."""

    feeder_code = serializers.CharField(source="feeder.code", read_only=True, default=None)

    class Meta:
        model = LoadForecast
        fields = [
            "id",
            "target_scope",
            "feeder",
            "feeder_code",
            "forecast_timestamp",
            "predicted_demand_kw",
            "model_version",
            "generated_at",
        ]
        read_only_fields = fields


class ForecastEvaluationSerializer(serializers.ModelSerializer):
    """Serializer for stored ForecastEvaluation metrics."""

    feeder_code = serializers.CharField(source="feeder.code", read_only=True, default=None)

    class Meta:
        model = ForecastEvaluation
        fields = [
            "id",
            "target_scope",
            "feeder",
            "feeder_code",
            "model_version",
            "train_size",
            "test_size",
            "mae",
            "rmse",
            "mape_percent",
            "evaluated_at",
        ]
        read_only_fields = fields
