"""Django admin registration for Load Forecasting."""

from django.contrib import admin

from modules.forecasting.models import ForecastEvaluation, LoadForecast


@admin.register(LoadForecast)
class LoadForecastAdmin(admin.ModelAdmin):
    list_display = (
        "target_scope",
        "feeder",
        "forecast_timestamp",
        "predicted_demand_kw",
        "model_version",
        "generated_at",
    )
    list_filter = ("target_scope", "model_version")


@admin.register(ForecastEvaluation)
class ForecastEvaluationAdmin(admin.ModelAdmin):
    list_display = (
        "target_scope",
        "feeder",
        "model_version",
        "train_size",
        "test_size",
        "mae",
        "rmse",
        "mape_percent",
        "evaluated_at",
    )
    list_filter = ("target_scope", "model_version")
