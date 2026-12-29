# Worker & Simulator Code Map

## Active Production-Style Consumer
- **File:** [apps/api/modules/meters/management/commands/consume_meter_events.py](../../apps/api/modules/meters/management/commands/consume_meter_events.py)
- **Compose Service:** `meter-consumer` in [docker-compose.yml](../../docker-compose.yml)
- **Behavior:** Subscribes to `meter.readings.v1` with `enable.auto.commit=False`, parses JSON, calls `process_meter_reading_event(payload)`, and commits the Kafka offset only after DB persistence succeeds.

## Management Simulators
- `apps/api/modules/assets/management/commands/seed_demo_data.py` — idempotent 2/4/8/40/40 synthetic grid seeder (`--reset` optional).
- `apps/api/modules/meters/management/commands/simulate_meter_readings.py` — generates category-differentiated kWh/V/A readings and publishes to Redpanda via `publish_meter_reading_event`.
- `apps/api/modules/outages/management/commands/simulate_fault.py` — injects synthetic feeder/transformer faults via `report_and_correlate_outage`.
- `simulators/scada_simulator/server.py` — isolated HTTP health server on `control_sim_net` (`:8090`).

## Phase 0 Placeholders (Not Used at Runtime)
- `workers/meter_ingestion/worker.py` (raises `NotImplementedError`; replaced in Phase 2 by `manage.py consume_meter_events`).
- Empty placeholder directories: `workers/forecasting`, `workers/outage_processor`, `workers/demand_response`.
