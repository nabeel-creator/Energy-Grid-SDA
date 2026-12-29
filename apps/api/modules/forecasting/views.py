"""API views for Load Forecasting."""

from rest_framework import status
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from modules.forecasting.models import ForecastEvaluation, ForecastScope, LoadForecast
from modules.forecasting.serializers import (
    ForecastEvaluationSerializer,
    ForecastGenerateSerializer,
    LoadForecastSerializer,
)
from modules.forecasting.services import (
    InsufficientHistoryError,
    aggregate_hourly_demand,
    generate_load_forecasts,
)
from modules.identity.permissions import IsInternalGridUser


class LoadForecastListView(APIView):
    """
    GET /api/forecasts/load/
    Returns upcoming/stored forecasts, latest model evaluations, and historical hourly demand.
    """

    permission_classes = [IsInternalGridUser]

    def get(self, request: Request) -> Response:
        target_scope = request.query_params.get("target_scope", ForecastScope.GRID)
        feeder_param = request.query_params.get("feeder")
        feeder_id = int(feeder_param) if feeder_param else None

        forecasts_qs = LoadForecast.objects.select_related("feeder").filter(
            target_scope=target_scope
        )
        evals_qs = ForecastEvaluation.objects.select_related("feeder").filter(
            target_scope=target_scope
        )
        if target_scope == ForecastScope.FEEDER and feeder_id is not None:
            forecasts_qs = forecasts_qs.filter(feeder_id=feeder_id)
            evals_qs = evals_qs.filter(feeder_id=feeder_id)

        try:
            history = aggregate_hourly_demand(target_scope=target_scope, feeder_id=feeder_id)
        except ValueError:
            history = []

        actual_by_hour = {p.timestamp: round(p.demand_kw, 4) for p in history}
        recent_history = [
            {"timestamp": p.timestamp.isoformat(), "actual_demand_kw": round(p.demand_kw, 4)}
            for p in history[-48:]
        ]

        serialized_forecasts = LoadForecastSerializer(forecasts_qs[:72], many=True).data
        for item in serialized_forecasts:
            # Attach actual demand when historical reading exists for that timestamp
            ts_str = item["forecast_timestamp"]
            matched = next(
                (val for ts, val in actual_by_hour.items() if ts.isoformat() == ts_str),
                None,
            )
            item["actual_demand_kw"] = matched

        return Response(
            {
                "target_scope": target_scope,
                "feeder_id": feeder_id,
                "evaluations": ForecastEvaluationSerializer(evals_qs[:6], many=True).data,
                "forecasts": serialized_forecasts,
                "historical_demand": recent_history,
            }
        )


class GenerateForecastView(APIView):
    """POST /api/forecasts/generate/ - Train models, evaluate chronologically, and forecast."""

    permission_classes = [IsInternalGridUser]

    def post(self, request: Request) -> Response:
        serializer = ForecastGenerateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        feeder = data.get("feeder_id")

        try:
            result = generate_load_forecasts(
                target_scope=data["target_scope"],
                feeder_id=feeder.id if feeder is not None else None,
                horizon_hours=data["horizon_hours"],
            )
        except InsufficientHistoryError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        return Response(
            {
                "baseline_evaluation": ForecastEvaluationSerializer(
                    result["baseline_evaluation"]
                ).data,
                "ml_evaluation": ForecastEvaluationSerializer(result["ml_evaluation"]).data,
                "forecasts": LoadForecastSerializer(result["forecasts"], many=True).data,
            },
            status=status.HTTP_201_CREATED,
        )
