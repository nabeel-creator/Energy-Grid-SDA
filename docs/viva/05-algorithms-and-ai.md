# Viva Section E — Algorithms & AI (Q31–Q38)

### Q31. How does NetworkX BFS detect affected customers during an outage?
**Simple answer:** After marking the faulted asset inactive, we run BFS (`nx.bfs_tree`) from every active substation; any customer not reached is recorded in `OutageAffectedCustomer`.
**Detailed explanation:** Because `build_grid_topology_graph(active_only=True)` excludes inactive assets and open/faulted ties, BFS naturally finds all energized connected components.
**Our implementation:** `find_energized_nodes()` and `find_unreachable_customer_ids()` in `modules/topology/services.py`.
**Possible follow-up:** What if a closed tie switch provides an alternate path? -> BFS traverses the tie edge and keeps those customers energized (`0` affected).
**Common mistake:** Assuming every customer under a faulted feeder is always de-energized even when a closed tie switch exists.

### Q32. Why do you use a chronological train/test split in Load Forecasting instead of `train_test_split(..., shuffle=True)`?
**Simple answer:** Shuffling time-series data leaks future observations into training, causing overly optimistic accuracy that fails in production.
**Detailed explanation:** We split the contiguous hourly series 80% train / 20% test in strict time order (`X[:split_idx]`, `X[split_idx:]`) and evaluate both `baseline-prev-day-v1` and `RandomForestRegressor`.
**Our implementation:** `generate_load_forecasts()` in `apps/api/modules/forecasting/services.py`.
**Possible follow-up:** What features are used? -> `hour_of_day`, `day_of_week`, `lag_1h`, `lag_2h`, and `lag_24h`.
**Common mistake:** Using future hours or target values as features (target leakage).

### Q33. What happens when there is insufficient historical data for forecasting?
**Simple answer:** `build_lag_features()` raises `InsufficientHistoryError` (`400 Bad Request`) if fewer than `48` contiguous hourly intervals exist.
**Detailed explanation:** We need `24` hours to form `lag_24h` features plus at least `24` hours for a meaningful chronological train/test split—we never fabricate fake forecasts.
**Our implementation:** `MIN_HISTORY_HOURS = 48` in `apps/api/modules/forecasting/services.py`.
**Possible follow-up:** How are missing hours between the first and last reading handled? -> Filled with `0.0` kW so lag offsets align to exact 1-hour steps.
**Common mistake:** Generating random numbers when history is missing.

### Q34. Explain MAE, RMSE, and MAPE in your forecasting evaluation.
**Simple answer:** MAE is average absolute error in kW, RMSE penalizes large errors more heavily, and MAPE is percentage error when actual demand > 0.
**Detailed explanation:** Stored in `ForecastEvaluation` for both the lag-24h baseline and `RandomForestRegressor` so examiners can compare ML against a simple baseline.
**Our implementation:** `compute_metrics()` in `apps/api/modules/forecasting/services.py`.
**Possible follow-up:** When is `mape_percent` `None`? -> When all test actuals are `0.0` (avoiding division by zero).
**Common mistake:** Dividing by zero in MAPE on zero-consumption intervals.

### Q35. How does the OR-Tools CP-SAT restoration model work?
**Simple answer:** It uses binary decision variables `x[i]` (select candidate tie action `i` or not) to maximize priority-weighted restored load subject to feeder capacity and switching limits.
**Detailed explanation:** Only valid, non-faulted candidate actions from `build_candidate_actions()` enter the solver. Constraints enforce `<= 1` tie per transformer, `sum(demand) <= feeder_available_kw`, and `sum(x) <= max_switches`.
**Our implementation:** `_select_ortools()` in `apps/api/modules/restoration/services.py`.
**Possible follow-up:** Why compare Greedy and OR-Tools? -> Greedy is fast (`O(n log n)`) but can make locally suboptimal choices under tight capacity; OR-Tools finds the global optimum within 5s.
**Common mistake:** Letting the optimizer consider faulted connections.

### Q36. How does your solar PV simulation calculate energy output?
**Simple answer:** It multiplies `min(requested_power_kw, rated_power_kw)` by a daylight sine factor (`06:00–18:00`) and a simulated weather multiplier.
**Detailed explanation:** Output is `0` at night (`hour < 6` or `hour > 18`), peaks at `12:00`, and scales by `1.00` (`clear`), `0.60` (`partly_cloudy`), or `0.25` (`overcast`).
**Our implementation:** `calculate_solar_irradiance_factor()` and `execute_der_dispatch()` in `apps/api/modules/der/services.py`.
**Possible follow-up:** Are these real irradiance measurements? -> No, purely synthetic academic simulation.
**Common mistake:** Allowing solar output at midnight.

### Q37. How does Demand Response proportional allocation guarantee fairness?
**Simple answer:** Every participating customer reduces the same percentage of their `eligible_flexible_load_kw`, resulting in `0.00%` fairness spread.
**Detailed explanation:** `ratio = min(1.0, target_reduction_kw / total_flexible_kw)`, so no customer is ever asked for more than 100% of their flexibility.
**Our implementation:** `allocate_and_activate_dr_event()` in `apps/api/modules/demand_response/services.py`.
**Possible follow-up:** What if `target_reduction_kw` exceeds total flexible capacity? -> `min(1.0, ...)` caps allocation at 100% of available flexibility.
**Common mistake:** Dividing `target_reduction_kw` equally by customer count regardless of customer size.

### Q38. Why does `RestorationPlan` track `capacity_violations`?
**Simple answer:** As an explicit verification metric confirming that accepted plans have `0` capacity violations.
**Detailed explanation:** `_persist_plan()` independently sums allocated load per feeder against `feeder_available_kw` and records `capacity_violations`.
**Our implementation:** `_persist_plan()` in `apps/api/modules/restoration/services.py`.
**Possible follow-up:** What is `capacity_utilization_pct`? -> `(restored_demand / total_available_capacity) * 100`.
**Common mistake:** Ignoring capacity checks after the solver returns.
