# Presentation Outline (14 Slides — 16:9 Widescreen)

**Theme:** Dark Navy (`#0B132B`), Slate Panels (`#1C2541`), Emerald Energy Accent (`#10B981`), Amber Warning Accent (`#F59E0B`), Crisp White/Slate Text.

1. **Slide 1 — Title:** National Energy Grid Management & Demand Response Platform (Project 26 — Software Design & Architecture).
2. **Slide 2 — The Problem:** Fragmented utility data, manual outage tracing, capacity overloads during restoration, and peak demand stress.
3. **Slide 3 — Project Vision & Safety Constraint:** Simulated academic utility platform; strict isolation from real SCADA/live grids (`SIMULATION_MODE=simulated`).
4. **Slide 4 — Key Features & User Roles:** 6 Django Group roles (`Administrator`, `Grid Operator`, `Grid Planner`, `Forecast Analyst`, `Demand Response Manager`, `Customer`) and 8 core capabilities.
5. **Slide 5 — System Context:** Operators, Analysts, Synthetic Simulators -> Platform -> Isolated SCADA Simulator.
6. **Slide 6 — System Architecture:** Next.js 15 -> Django Modular Monolith (11 modules) -> PostgreSQL/TimescaleDB + Redis + Redpanda -> `meter-consumer` -> `control_sim_net`.
7. **Slide 7 — Database & Grid Topology:** 5-tier asset hierarchy (`Substation -> Feeder -> Transformer -> Customer -> Meter`) + `GridConnection`/`GridSwitch` projected into NetworkX `nx.Graph`.
8. **Slide 8 — Smart Meter Data Pipeline:** `simulate_meter_readings` -> `POST /api/meters/readings/` (`202`) -> Redpanda `meter.readings.v1` -> `consume_meter_events` (manual commit, UUID idempotency) -> PostgreSQL.
9. **Slide 9 — Intelligence & Algorithms:** Chronological Load Forecasting (`baseline-prev-day-v1` vs `RandomForestRegressor`), NetworkX BFS Outage Correlation, Greedy vs OR-Tools CP-SAT Restoration.
10. **Slide 10 — Safety, DER & Demand Response:** Independent Safety Validation Gate (`ControlAuditLog`), Solar/Battery simulation, Proportional DR allocation (`0.00%` fairness spread), Revisioned `Decimal` Billing.
11. **Slide 11 — Implementation & Demonstration:** 14-route Next.js Operational Dashboard & end-to-end demonstration flow.
12. **Slide 12 — Verification & Measured Results:** Verified CI/test suite (`ruff`: 0 errors, `manage.py check`: 0 issues, `pytest`: 40/40 passed, Next.js `lint`/`typecheck`/`build`: 0 errors across 14 routes).
13. **Slide 13 — Limitations & Future Scope:** Docker Desktop stopped on host during final check (no live multi-container run/benchmarks yet); no DLQ; no full AC power-flow solver.
14. **Slide 14 — Conclusion:** Clean modular monolith, explainable algorithms, defense-in-depth safety, and reproducible engineering foundation.
