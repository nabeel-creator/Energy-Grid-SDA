# Speaker Notes — National Energy Grid Management & Demand Response Platform

- **Slide 1 (Title):** Introduce Project 26 for Software Design and Architecture. Emphasize that this is an enterprise-style simulated electricity utility platform. *Transition:* Let's look at why utilities need this software.
- **Slide 2 (The Problem):** Explain how utilities struggle with fragmented meter data, slow outage localization, unsafe restoration switching, and peak load spikes. *Transition:* Here is our vision and strict safety boundary.
- **Slide 3 (Vision & Safety):** Stress the academic safety constraint: zero connection to physical SCADA or real customers; enforced by `SIMULATION_MODE=simulated` and `control_sim_net`. *Transition:* Who uses this platform?
- **Slide 4 (Features & Roles):** Walk through the 6 Django Group roles and explain how `IsInternalGridUser` blocks `Customer` accounts from internal APIs (`403 Forbidden`). *Transition:* Let's see the system context.
- **Slide 5 (System Context):** Explain external actors (Operators, Analysts, Synthetic Simulators) and the isolated SCADA simulator boundary. *Transition:* Inside the platform, how are containers organized?
- **Slide 6 (Architecture):** Defend the **Modular Monolith + Async Consumer** choice over 10 microservices: shared ACID transactions, simple deployment, and decoupled ingestion via Redpanda. *Transition:* How is grid data modeled?
- **Slide 7 (Database & Topology):** Trace `Substation -> Feeder -> Transformer -> Customer -> Meter` (`PROTECT` FKs, `DecimalField`s) and explain why NetworkX builds an in-memory graph from PostgreSQL on demand. *Transition:* How do meter readings enter this database?
- **Slide 8 (Meter Pipeline):** Explain `POST /api/meters/readings/` (`202 Accepted`), `acks=all`, manual Kafka offset commits (`enable.auto.commit=False`), and UUID `event_id` idempotency. *Transition:* Once data is stored, what intelligence runs on it?
- **Slide 9 (Algorithms):** Explain chronological 80/20 forecasting (no target leakage), NetworkX BFS outage detection, and Greedy vs. OR-Tools CP-SAT restoration with zero capacity violations. *Transition:* How do we guarantee safety and balance demand?
- **Slide 10 (Safety, DER & DR):** Highlight the independent safety gate (`ControlAuditLog`), solar/battery SoC constraints, proportional DR (`0.00%` fairness spread), and revisioned billing. *Transition:* Let's look at the implemented UI.
- **Slide 11 (Implementation):** Summarize the 14 Next.js App Router pages and the end-to-end demo storyline. *Transition:* How did we verify the system?
- **Slide 12 (Results):** Present only verified test & build facts: `40/40` pytest tests passing, `ruff` clean, Next.js `tsc` + `next build` clean. *Transition:* Let's be transparent about limitations.
- **Slide 13 (Limitations & Future Scope):** State honestly that live Docker Compose benchmarks were not run on this host because Docker Desktop was stopped, and note Phase 4 items (DLQ, Grafana dashboards). *Transition:* To conclude...
- **Slide 14 (Conclusion):** Summarize the architectural discipline, explainable algorithms, and readiness for viva defense.
