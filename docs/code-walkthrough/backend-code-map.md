# Backend Code Map (`apps/api/`)

| Module | Important Files | Key Classes & Functions |
|---|---|---|
| `config` | `settings/base.py`, `urls.py` | Root URL routing, DRF `JWTAuthentication`, `SIMPLE_JWT`, `REDPANDA_BROKERS` |
| `common` | `views.py`, `dashboard_views.py`, `pagination.py` | `HealthCheckView`, `DashboardSummaryView`, `SystemStatusView`, `StandardResultsSetPagination` |
| `modules/identity` | `roles.py`, `permissions.py`, `views.py`, `setup_roles.py` | `ensure_roles_exist`, `IsInternalGridUser`, `IsAdministrator`, `MeView` |
| `modules/assets` | `models.py`, `serializers.py`, `views.py`, `seed_demo_data.py` | `Substation`, `Feeder`, `Transformer`, `Customer`, `Meter`, `ProtectedDeleteMixin` |
| `modules/topology` | `models.py`, `services.py`, `views.py` | `GridConnection`, `GridSwitch`, `build_grid_topology_graph`, `find_energized_nodes`, `find_unreachable_customer_ids` |
| `modules/meters` | `models.py`, `kafka.py`, `services.py`, `consume_meter_events.py` | `MeterReading`, `publish_meter_reading_event`, `process_meter_reading_event` |
| `modules/forecasting` | `models.py`, `services.py`, `views.py` | `LoadForecast`, `ForecastEvaluation`, `aggregate_hourly_demand`, `build_lag_features`, `generate_load_forecasts` |
| `modules/outages` | `models.py`, `services.py`, `views.py`, `simulate_fault.py` | `Outage`, `OutageAffectedCustomer`, `report_and_correlate_outage` |
| `modules/restoration` | `models.py`, `services.py`, `views.py` | `RestorationPlan`, `SwitchingOrder`, `build_candidate_actions`, `_select_greedy`, `_select_ortools`, `execute_restoration_plan` |
| `modules/audit` | `models.py`, `safety.py` | `ControlAuditLog`, `validate_switching_operation`, `validate_der_dispatch` |
| `modules/der` | `models.py`, `services.py`, `views.py` | `DERUnit`, `DERDispatch`, `calculate_solar_irradiance_factor`, `execute_der_dispatch` |
| `modules/demand_response` | `models.py`, `services.py`, `views.py` | `DemandResponseEvent`, `DemandResponseParticipation`, `allocate_and_activate_dr_event` |
| `modules/billing` | `models.py`, `services.py`, `views.py` | `Tariff`, `Bill`, `generate_customer_bill` |
