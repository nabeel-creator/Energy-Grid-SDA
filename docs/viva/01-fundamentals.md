# Viva Section A — Project Fundamentals (Q1–Q7)

### Q1. What problem does the National Energy Grid Management and Demand Response Platform solve?
**Simple answer:** It provides a unified, simulated utility platform for monitoring grid assets, ingesting smart meter readings, forecasting load, detecting outages, planning capacity-safe restoration, managing DERs, and billing customers.
**Detailed explanation:** Utilities face fragmented data across telemetry, asset registries, outage detection, and customer billing. Our platform integrates these workflows with event-driven ingestion and constraint-aware optimization.
**Our implementation:** Modular monolith in `apps/api/modules/` paired with Next.js dashboard in `apps/web/`.
**Possible follow-up:** Why is this a simulation instead of a live grid controller? -> Safety constraint: academic projects must never connect to physical SCADA or live power equipment.
**Common mistake:** Claiming the platform controls real physical substations or uses real utility customer data.

### Q2. Who are the target users of this system?
**Simple answer:** Grid Operators, Grid Planners, Forecast Analysts, Demand Response Managers, Administrators, and Customers.
**Detailed explanation:** Internal utility roles manage assets, outages, forecasts, and DR events; Customer accounts are blocked from internal operational APIs.
**Our implementation:** `ALL_ROLES` and `INTERNAL_GRID_ROLES` in `apps/api/modules/identity/roles.py` enforced by `IsInternalGridUser`.
**Possible follow-up:** How do you prevent a Customer account from calling `/api/outages/`? -> `IsInternalGridUser` returns `False` (`403 Forbidden`) because `Customer` is not in `INTERNAL_GRID_ROLES`.
**Common mistake:** Saying authentication alone (`IsAuthenticated`) is enough without role checks.

### Q3. Why is capacity validation critical during power restoration?
**Simple answer:** Restoring customers onto an alternate feeder without checking its remaining capacity would overload lines and cause a second outage.
**Detailed explanation:** When a feeder faults, switching customers to a healthy neighbor adds load. Both our Greedy and OR-Tools solvers enforce feeder capacity, transformer capacity, and connection capacity constraints.
**Our implementation:** `build_candidate_actions()` and `_select_ortools()` in `apps/api/modules/restoration/services.py`.
**Possible follow-up:** What happens if no alternate feeder has enough capacity? -> The plan is marked `infeasible` with `0` capacity violations.
**Common mistake:** Assuming any connected path in the graph is automatically safe to energize.

### Q4. What is Demand Response and why do utilities use it?
**Simple answer:** Demand Response reduces peak electricity demand by asking participating customers to temporarily shed flexible load instead of building expensive peak power plants.
**Detailed explanation:** During peak hours, utilities schedule DR events with a target kW reduction and allocate reductions fairly across eligible customers.
**Our implementation:** `DemandResponseEvent` and `allocate_and_activate_dr_event()` in `apps/api/modules/demand_response/services.py`.
**Possible follow-up:** How do you measure fairness? -> `fairness_spread_pct` = difference between maximum and minimum reduction burden percentage across participants.
**Common mistake:** Allocating more kW reduction than a customer's `eligible_flexible_load_kw`.

### Q5. What is the difference between Phase 2 and Phase 3 in your project?
**Simple answer:** Phase 2 built the core platform (auth, assets, topology, Redpanda meter pipeline, dashboard); Phase 3 added intelligence and operations (forecasting, outages, restoration optimization, DER, DR, billing, safety gate).
**Detailed explanation:** This phased approach ensured the data foundation and event pipeline worked before adding ML and optimization on top.
**Our implementation:** Tracked in `docs/implementation-status.md`.
**Possible follow-up:** Which Phase 3 module depends directly on Phase 2 meter readings? -> Both `forecasting` (`aggregate_hourly_demand`) and `billing` (`generate_customer_bill`).
**Common mistake:** Mixing up which features are implemented vs. planned for Phase 4.

### Q6. Why do you separate `Customer` and `Meter` in the data model?
**Simple answer:** A customer is a billing/service entity, while a smart meter is physical hardware that can be replaced or placed in maintenance without deleting customer history.
**Detailed explanation:** `Meter` has a `OneToOneField` to `Customer` (`on_delete=models.PROTECT`), keeping serial numbers and installation timestamps separate from customer category and billing records.
**Our implementation:** `Customer` and `Meter` in `apps/api/modules/assets/models.py`.
**Possible follow-up:** What happens if you try to assign two meters to one customer? -> SQLite/PostgreSQL raises `IntegrityError` due to the `OneToOneField` constraint.
**Common mistake:** Saying `Customer` and `Meter` have a many-to-many relationship.

### Q7. What are the main safety boundaries in this project?
**Simple answer:** `SIMULATION_MODE=simulated` enforcement, `control_sim_net` Docker network isolation, and the independent safety validation gate.
**Detailed explanation:** Even if an optimizer proposes a switching action, `validate_switching_operation` independently verifies switch state, fault status, and capacity before any simulated command is sent.
**Our implementation:** `packages/grid_domain/safety.py`, `docker-compose.yml`, and `apps/api/modules/audit/safety.py`.
**Possible follow-up:** Where are safety decisions stored? -> In `ControlAuditLog` (`apps/api/modules/audit/models.py`).
**Common mistake:** Saying the restoration optimizer itself is the final safety check.
