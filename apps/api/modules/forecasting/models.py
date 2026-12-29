"""Domain models for short-term electricity load forecasting."""

from django.db import models

from modules.assets.models import Feeder


class ForecastScope(models.TextChoices):
    """Target aggregation scope for load forecasts."""

    GRID = "grid", "Grid-wide"
    FEEDER = "feeder", "Feeder-level"


class LoadForecast(models.Model):
    """Predicted hourly electricity demand (kW) for grid or feeder scope."""

    target_scope = models.CharField(
        max_length=16,
        choices=ForecastScope.choices,
        default=ForecastScope.GRID,
    )
    feeder = models.ForeignKey(
        Feeder,
        null=True,
        blank=True,
        on_delete=models.PROTECT,
        related_name="load_forecasts",
    )
    forecast_timestamp = models.DateTimeField(db_index=True)
    predicted_demand_kw = models.DecimalField(max_digits=12, decimal_places=4)
    model_version = models.CharField(max_length=64)
    generated_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["forecast_timestamp", "-generated_at"]

    def __str__(self) -> str:
        scope = self.feeder.code if self.feeder else "GRID"
        return f"{scope} @ {self.forecast_timestamp.isoformat()} ({self.predicted_demand_kw} kW)"


class ForecastEvaluation(models.Model):
    """Chronological holdout evaluation metrics for forecasting models."""

    target_scope = models.CharField(
        max_length=16,
        choices=ForecastScope.choices,
        default=ForecastScope.GRID,
    )
    feeder = models.ForeignKey(
        Feeder,
        null=True,
        blank=True,
        on_delete=models.PROTECT,
        related_name="forecast_evaluations",
    )
    model_version = models.CharField(max_length=64)
    train_size = models.PositiveIntegerField()
    test_size = models.PositiveIntegerField()
    mae = models.DecimalField(max_digits=12, decimal_places=4)
    rmse = models.DecimalField(max_digits=12, decimal_places=4)
    mape_percent = models.DecimalField(
        max_digits=8,
        decimal_places=2,
        null=True,
        blank=True,
    )
    evaluated_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-evaluated_at"]

    def __str__(self) -> str:
        scope = self.feeder.code if self.feeder else "GRID"
        return f"{scope} [{self.model_version}] MAE={self.mae}"
