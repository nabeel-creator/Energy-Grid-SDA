"""Short-term electricity load forecasting pipeline using historical meter readings."""

import math
from dataclasses import dataclass
from datetime import datetime, timedelta
from decimal import Decimal

import numpy as np
from django.db import transaction
from django.db.models import Sum
from django.db.models.functions import TruncHour
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error

from modules.assets.models import Feeder
from modules.forecasting.models import ForecastEvaluation, ForecastScope, LoadForecast
from modules.meters.models import MeterReading

BASELINE_MODEL_VERSION = "baseline-prev-day-v1"
ML_MODEL_VERSION = "rf-regressor-v1"
LAG_HOURS = 24
MIN_HISTORY_HOURS = 48  # At least 24h for lag features + 24h for chronological train/test split


class InsufficientHistoryError(ValueError):
    """Raised when there are too few hourly intervals to train and evaluate a model."""


@dataclass(frozen=True)
class HourlyDemandPoint:
    """Single hourly demand observation (kWh summed over 1-hour bucket = average kW)."""

    timestamp: datetime
    demand_kw: float


def aggregate_hourly_demand(
    target_scope: str = ForecastScope.GRID,
    feeder_id: int | None = None,
) -> list[HourlyDemandPoint]:
    """
    Aggregate validated MeterReading records into contiguous hourly intervals.

    Missing intervals between the earliest and latest reading hour are filled with 0.0 kW
    so lag features (t-1h, t-2h, t-24h) align on a uniform 1-hour grid.
    """
    qs = MeterReading.objects.all()
    if target_scope == ForecastScope.FEEDER:
        if feeder_id is None:
            raise ValueError("feeder_id is required when target_scope is 'feeder'.")
        qs = qs.filter(meter__customer__transformer__feeder_id=feeder_id)

    rows = (
        qs.annotate(hour=TruncHour("reading_timestamp"))
        .values("hour")
        .annotate(total_kwh=Sum("energy_kwh"))
        .order_by("hour")
    )
    if not rows:
        return []

    by_hour: dict[datetime, float] = {
        row["hour"]: float(row["total_kwh"] or 0.0) for row in rows if row["hour"] is not None
    }
    if not by_hour:
        return []

    start_hour = min(by_hour.keys())
    end_hour = max(by_hour.keys())
    series: list[HourlyDemandPoint] = []
    current = start_hour
    while current <= end_hour:
        series.append(HourlyDemandPoint(timestamp=current, demand_kw=by_hour.get(current, 0.0)))
        current += timedelta(hours=1)
    return series


def build_lag_features(
    series: list[HourlyDemandPoint],
) -> tuple[np.ndarray, np.ndarray, np.ndarray, list[datetime]]:
    """
    Build supervised feature matrix X and target y without target leakage.

    Features for hour t (t >= 24):
        [hour_of_day, day_of_week, lag_1h, lag_2h, lag_24h]
    Also returns baseline predictions (lag_24h) and target timestamps.
    """
    if len(series) < MIN_HISTORY_HOURS:
        raise InsufficientHistoryError(
            f"At least {MIN_HISTORY_HOURS} contiguous hourly intervals are required "
            f"to train and evaluate forecasting models (found {len(series)})."
        )

    features: list[list[float]] = []
    targets: list[float] = []
    baseline_preds: list[float] = []
    timestamps: list[datetime] = []

    for idx in range(LAG_HOURS, len(series)):
        point = series[idx]
        lag_1h = series[idx - 1].demand_kw
        lag_2h = series[idx - 2].demand_kw
        lag_24h = series[idx - LAG_HOURS].demand_kw
        features.append(
            [
                float(point.timestamp.hour),
                float(point.timestamp.weekday()),
                lag_1h,
                lag_2h,
                lag_24h,
            ]
        )
        targets.append(point.demand_kw)
        baseline_preds.append(lag_24h)
        timestamps.append(point.timestamp)

    return (
        np.array(features, dtype=float),
        np.array(targets, dtype=float),
        np.array(baseline_preds, dtype=float),
        timestamps,
    )


def compute_metrics(y_true: np.ndarray, y_pred: np.ndarray) -> dict[str, Decimal | None]:
    """Compute MAE, RMSE, and MAPE % (None when all actuals are zero)."""
    mae_val = float(mean_absolute_error(y_true, y_pred))
    rmse_val = math.sqrt(float(mean_squared_error(y_true, y_pred)))

    non_zero_mask = y_true > 0.0
    if np.any(non_zero_mask):
        mape_val = float(
            np.mean(np.abs((y_true[non_zero_mask] - y_pred[non_zero_mask]) / y_true[non_zero_mask]))
            * 100.0
        )
        mape_dec: Decimal | None = Decimal(str(round(mape_val, 2)))
    else:
        mape_dec = None

    return {
        "mae": Decimal(str(round(mae_val, 4))),
        "rmse": Decimal(str(round(rmse_val, 4))),
        "mape_percent": mape_dec,
    }


@transaction.atomic
def generate_load_forecasts(
    target_scope: str = ForecastScope.GRID,
    feeder_id: int | None = None,
    horizon_hours: int = 24,
) -> dict[str, object]:
    """
    Train baseline and RandomForestRegressor models with chronological split,
    store evaluation metrics, and generate upcoming hourly forecasts.
    """
    feeder: Feeder | None = None
    if target_scope == ForecastScope.FEEDER:
        feeder = Feeder.objects.get(pk=feeder_id)

    series = aggregate_hourly_demand(target_scope=target_scope, feeder_id=feeder_id)
    X, y, baseline_preds, _ = build_lag_features(series)

    # Chronological 80/20 split (never shuffle time-series observations)
    split_idx = max(1, int(len(X) * 0.8))
    if split_idx >= len(X):
        split_idx = len(X) - 1

    X_train, X_test = X[:split_idx], X[split_idx:]
    y_train, y_test = y[:split_idx], y[split_idx:]
    baseline_test = baseline_preds[split_idx:]

    model = RandomForestRegressor(n_estimators=50, random_state=42)
    model.fit(X_train, y_train)
    ml_test_pred = model.predict(X_test)

    baseline_metrics = compute_metrics(y_test, baseline_test)
    ml_metrics = compute_metrics(y_test, ml_test_pred)

    baseline_eval = ForecastEvaluation.objects.create(
        target_scope=target_scope,
        feeder=feeder,
        model_version=BASELINE_MODEL_VERSION,
        train_size=len(X_train),
        test_size=len(X_test),
        mae=baseline_metrics["mae"],
        rmse=baseline_metrics["rmse"],
        mape_percent=baseline_metrics["mape_percent"],
    )
    ml_eval = ForecastEvaluation.objects.create(
        target_scope=target_scope,
        feeder=feeder,
        model_version=ML_MODEL_VERSION,
        train_size=len(X_train),
        test_size=len(X_test),
        mae=ml_metrics["mae"],
        rmse=ml_metrics["rmse"],
        mape_percent=ml_metrics["mape_percent"],
    )

    # Refit on full history before generating future horizon predictions
    model.fit(X, y)

    history_values = [p.demand_kw for p in series]
    last_ts = series[-1].timestamp
    created_forecasts: list[LoadForecast] = []

    for step in range(1, horizon_hours + 1):
        next_ts = last_ts + timedelta(hours=step)
        lag_1h = history_values[-1]
        lag_2h = history_values[-2]
        lag_24h = history_values[-LAG_HOURS]
        row = np.array(
            [[float(next_ts.hour), float(next_ts.weekday()), lag_1h, lag_2h, lag_24h]],
            dtype=float,
        )
        pred_kw = max(0.0, float(model.predict(row)[0]))
        history_values.append(pred_kw)

        created_forecasts.append(
            LoadForecast.objects.create(
                target_scope=target_scope,
                feeder=feeder,
                forecast_timestamp=next_ts,
                predicted_demand_kw=Decimal(str(round(pred_kw, 4))),
                model_version=ML_MODEL_VERSION,
            )
        )

    return {
        "baseline_evaluation": baseline_eval,
        "ml_evaluation": ml_eval,
        "forecasts": created_forecasts,
    }
