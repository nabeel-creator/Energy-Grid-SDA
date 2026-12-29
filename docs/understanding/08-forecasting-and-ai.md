# 08 — Forecasting and AI

## 1. Pipeline Overview ([apps/api/modules/forecasting/services.py](../../apps/api/modules/forecasting/services.py))
1. **Hourly Aggregation (`aggregate_hourly_demand`):** Sums `MeterReading.energy_kwh` per hour (`TruncHour`) for `grid` or `feeder` scope, filling missing hours with `0.0` kW so lag intervals align.
2. **Lag Features (`build_lag_features`):** Requires at least `MIN_HISTORY_HOURS = 48` contiguous hourly points. For each hour `t >= 24`, builds `[hour_of_day, day_of_week, lag_1h, lag_2h, lag_24h]`.
3. **No Target Leakage & Chronological Split:** Observations are **never** randomly shuffled; the first 80% train and final 20% test chronologically.
4. **Baseline vs. ML Model:**
   - `baseline-prev-day-v1`: predicts `lag_24h` (same hour yesterday).
   - `rf-regressor-v1`: `RandomForestRegressor(n_estimators=50, random_state=42)`.
5. **Evaluation (`compute_metrics`):** Computes `MAE`, `RMSE`, and `MAPE %` (when non-zero actuals exist), storing results in `ForecastEvaluation`.

## 2. Limitations
- Requires >= 48 hours of history; raises `InsufficientHistoryError` (`400 Bad Request`) otherwise.
- Accuracy depends on synthetic data patterns; multi-day weather/holiday exogenous features are not yet included.
