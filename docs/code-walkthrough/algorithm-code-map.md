# Algorithm Code Map

## 1. NetworkX BFS Outage Correlation
- **Location:** `modules/topology/services.py` (`find_energized_nodes`, `find_unreachable_customer_ids`) + `modules/outages/services.py` (`report_and_correlate_outage`).
- **Complexity:** \(O(V + E)\) per outage correlation.

## 2. Short-Term Load Forecasting
- **Location:** `modules/forecasting/services.py` (`aggregate_hourly_demand`, `build_lag_features`, `generate_load_forecasts`).
- **Model:** 80/20 chronological split, `baseline-prev-day-v1` vs `RandomForestRegressor(n_estimators=50, random_state=42)`.

## 3. Capacity-Constrained Restoration (Greedy vs. OR-Tools CP-SAT)
- **Location:** `modules/restoration/services.py` (`build_candidate_actions`, `_select_greedy`, `_select_ortools`).
- **CP-SAT Formulation:**
```python
model.Add(sum(x[i] for i in indices) <= 1)  # At most 1 tie per transformer
model.Add(sum(int(candidates[i].demand_kw * 100) * x[i] for i in indices) <= cap_scaled)
model.Add(sum(x) <= max_switches)
```

## 4. Proportional Demand Response & Fairness
- **Location:** `modules/demand_response/services.py` (`allocate_and_activate_dr_event`).
- **Formula:** `ratio = min(1.0, target_reduction_kw / total_flexible_kw)`; `requested = min(flex, round(flex * ratio, 4))`.
