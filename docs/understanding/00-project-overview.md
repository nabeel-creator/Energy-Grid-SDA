# 00 — Project Overview

## 1. What Problem Does This Platform Solve?
Electricity utilities must balance electricity supply and demand every second while keeping equipment safe and customers powered. Without software that unifies **grid topology**, **smart meter telemetry**, **demand forecasting**, **outage correlation**, and **restoration planning**, operators rely on disconnected spreadsheets and manual guesswork.

## 2. Why Is Grid Management Difficult?
- **High data volume:** Smart meters generate time-series readings that can arrive late, out of order, or duplicated over networks.
- **Physical constraints:** Feeders, transformers, and tie connections have strict capacity limits (`capacity_mw`, `rated_capacity_kva`). Restoring power without checking capacity can overload equipment.
- **Safety:** Switching and Distributed Energy Resource (DER) dispatch must never energize a faulted line or exceed battery limits.
- **Uncertainty:** Demand changes by hour, day of week, and weather.

## 3. Who Are Its Users?
Our system defines 6 logical roles via Django Groups ([apps/api/modules/identity/roles.py](../../apps/api/modules/identity/roles.py)):
1. **Administrator** — full system administration.
2. **Grid Operator** — monitors grid assets, outages, restoration execution, DER dispatch, and DR events.
3. **Grid Planner** — manages topology, capacities, and long-term planning.
4. **Forecast Analyst** — runs and evaluates load forecasting models.
5. **Demand Response Manager** — schedules and activates peak-reduction events.
6. **Customer** — restricted from internal operational endpoints (`403 Forbidden` on internal grid APIs).

## 4. Implementation Inventory (Actual vs. Outside Scope)

| Status | Capabilities in This Repository |
|---|---|
| **Implemented & Working (Verified via Tests)** | JWT auth & roles (`identity`), 5-tier Grid Asset CRUD (`assets`), NetworkX topology + `GridConnection`/`GridSwitch` (`topology`), Meter ingestion API + Redpanda producer/manual-commit consumer (`meters`), Load Forecasting baseline + `RandomForestRegressor` (`forecasting`), Outage correlation (`outages`), Greedy + OR-Tools CP-SAT restoration (`restoration`), Independent safety gate & `ControlAuditLog` (`audit`), Solar/Battery simulation (`der`), Proportional DR allocation (`demand_response`), Revisioned Tariff & Billing (`billing`), Next.js 14-route dashboard (`apps/web`). |
| **Implemented with Limitations** | `workers/meter_ingestion/worker.py` is a Phase 0 placeholder; actual Redpanda consumption runs via `python manage.py consume_meter_events` (`docker-compose.yml` `meter-consumer` service). Docker Compose live multi-container runtime was not executed on this host because Docker Desktop daemon was stopped. |
| **Outside Scope / Never Permitted** | Real SCADA hardware, live power-grid control, real customer PII, full AC power-flow solver, Kubernetes orchestration. |

## 5. Practical End-to-End Example
1. An operator seeds a synthetic grid (`2` substations, `4` feeders, `8` transformers, `40` customers, `40` meters) via `seed_demo_data`.
2. `simulate_meter_readings` publishes synthetic kWh/voltage/current events to Redpanda (`meter.readings.v1`), and `consume_meter_events` stores them idempotently in PostgreSQL.
3. `POST /api/forecasts/generate/` trains a baseline and `RandomForestRegressor` on hourly demand.
4. A simulated feeder fault (`POST /api/outages/`) marks the feeder inactive and uses NetworkX BFS to identify affected customers.
5. `POST /api/outages/{id}/restoration-plan/` computes Greedy and OR-Tools CP-SAT plans, which pass through `validate_switching_operation` before simulated execution.
