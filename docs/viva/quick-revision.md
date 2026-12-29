# Quick Viva Revision Sheet

- **Project #26:** National Energy Grid Management and Demand Response Platform (Purely Simulated Academic System).
- **Architecture:** Django + DRF Modular Monolith (`11` modules) + Separate Redpanda Consumer (`consume_meter_events`) + Next.js 15 TypeScript Frontend + PostgreSQL/TimescaleDB + Redpanda + Redis + NetworkX + Scikit-learn + OR-Tools CP-SAT + Docker Compose.
- **6 Roles:** `Administrator`, `Grid Operator`, `Grid Planner`, `Forecast Analyst`, `Demand Response Manager`, `Customer` (blocked from internal APIs).
- **5-Tier Asset Hierarchy:** `Substation -> Feeder -> Transformer -> Customer -> Meter` (`PROTECT` FKs, `DecimalField`s).
- **3 Key Numbers to Remember:**
  - `seed_demo_data`: **2** substations, **4** feeders, **8** transformers, **40** customers, **40** meters.
  - `forecasting`: **48** minimum contiguous hours (`24h` lag + `24h` chronological 80/20 split).
  - **2** Docker networks: `app_net` (business) & `control_sim_net` (`internal: true`, isolated `scada-simulator`).
- **4 Safety/Reliability Pillars:**
  1. `MeterReading.event_id` (`unique=True`) + manual Kafka offset commits = idempotent ingestion.
  2. `validate_switching_operation` & `validate_der_dispatch` = independent safety gate + `ControlAuditLog`.
  3. `SIMULATION_MODE == "simulated"` = enforced in `packages/grid_domain/safety.py` and `audit/safety.py`.
  4. `Bill` revisions = `SUPERSEDED` prior bills, no duplicate charges.
