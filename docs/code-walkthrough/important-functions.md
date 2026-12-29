# Important Functions Reference

| Function | File | Purpose |
|---|---|---|
| `ensure_roles_exist()` | `modules/identity/roles.py` | Idempotently creates the 6 Django Groups |
| `build_grid_topology_graph()` | `modules/topology/services.py` | Projects PostgreSQL assets + active closed ties into `nx.Graph` |
| `publish_meter_reading_event()` | `modules/meters/kafka.py` | Flushes JSON event to Redpanda `meter.readings.v1` with `acks=all` |
| `process_meter_reading_event()` | `modules/meters/services.py` | Validates & inserts `MeterReading`; catches `IntegrityError` for duplicate `event_id` |
| `generate_load_forecasts()` | `modules/forecasting/services.py` | Trains baseline & RandomForest chronologically, saves evals + predictions |
| `report_and_correlate_outage()` | `modules/outages/services.py` | Marks asset inactive, runs BFS, records `OutageAffectedCustomer` |
| `generate_restoration_plans()` | `modules/restoration/services.py` | Runs Greedy & OR-Tools CP-SAT solvers and persists plans |
| `validate_switching_operation()` | `modules/audit/safety.py` | Independent safety gate for switch closures; logs to `ControlAuditLog` |
| `validate_der_dispatch()` | `modules/audit/safety.py` | Independent safety gate for solar/battery dispatches; logs to `ControlAuditLog` |
| `execute_der_dispatch()` | `modules/der/services.py` | Simulates solar generation or updates battery SoC atomically |
| `allocate_and_activate_dr_event()` | `modules/demand_response/services.py` | Proportionally allocates flexible load & computes fairness spread |
| `generate_customer_bill()` | `modules/billing/services.py` | Computes `Decimal` bill and handles idempotent revisions |
