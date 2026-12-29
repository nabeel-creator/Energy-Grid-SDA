# Viva Section H — Tricky Scenario-Based Questions (Q54–Q63)

### Q54. A smart meter sends the exact same reading payload twice. What happens?
**Simple answer:** Both may be published to Redpanda with the same `event_id`, but PostgreSQL stores only one `MeterReading` row; the duplicate is skipped.
**Detailed explanation:** `MeterReading.event_id` is `unique=True`, and `process_meter_reading_event` catches `IntegrityError` and returns `(None, False)`.
**Our implementation:** `modules/meters/models.py`, `modules/meters/services.py` (tested in `test_meters.py`).
**Possible follow-up:** What if the caller omitted `event_id` on both HTTP POSTs? -> The API generates two different UUIDs, treating them as two distinct readings—which is why real/simulated meters should supply their own deterministic `event_id`.
**Common mistake:** Saying Redpanda automatically deduplicates all messages without DB constraints.

### Q55. Redpanda becomes unavailable while readings are being posted. What happens?
**Simple answer:** `publish_meter_reading_event()` raises `BrokerUnavailableError` and `POST /api/meters/readings/` returns `503 Service Unavailable`.
**Detailed explanation:** The client knows the reading was not accepted and can retry; `/api/system/status/` also reports `redpanda: unhealthy`.
**Our implementation:** `modules/meters/kafka.py` and `modules/meters/views.py`.
**Possible follow-up:** Are any readings lost silently? -> No, because `202` is never returned on broker failure.
**Common mistake:** Returning `202 Accepted` when `flush()` times out.

### Q56. The meter consumer crashes right after inserting a reading into PostgreSQL, before committing the Kafka offset. What happens?
**Simple answer:** On restart, Redpanda redelivers the message, `process_meter_reading_event()` sees the duplicate `event_id`, skips it safely, and commits the offset.
**Detailed explanation:** This gives us **at-least-once delivery** with **idempotent processing** (effectively-once storage).
**Our implementation:** `consume_meter_events.py` (`enable.auto.commit=False`).
**Possible follow-up:** What if `auto.commit` had been `True`? -> The offset might commit *before* the DB write, losing the reading on crash.
**Common mistake:** Saying at-least-once delivery requires no deduplication in the consumer.

### Q57. A corrected reading arrives after a customer's bill was already generated. What happens?
**Simple answer:** Re-running `POST /api/billing/generate/` detects the changed `total_consumption_kwh`, marks the old bill `superseded`, and issues `revision_number = 2`.
**Detailed explanation:** The customer is never double-charged, and the audit history of revision 1 is preserved.
**Our implementation:** `generate_customer_bill()` in `modules/billing/services.py` (tested in `test_billing.py`).
**Possible follow-up:** What if no new readings arrived? -> Returns `200 OK` with `created: false` and the existing bill.
**Common mistake:** Deleting revision 1 or creating two `issued` bills for the same period.

### Q58. A feeder fails, but a normally-open tie switch is already closed to another active feeder. How does the system react?
**Simple answer:** `report_and_correlate_outage()` marks the feeder inactive, runs NetworkX BFS, reaches the customers via the closed tie, and records `0` affected customers.
**Detailed explanation:** Verified in `test_alternative_closed_connection_keeps_customers_energized` (`test_outages.py`).
**Our implementation:** `modules/topology/services.py` + `modules/outages/services.py`.
**Possible follow-up:** What if the tie switch was *open*? -> Then BFS cannot cross it, customers are marked affected, and restoration planning can propose closing it.
**Common mistake:** Hardcoding "feeder fault = all downstream customers affected" without graph traversal.

### Q59. An optimizer or user attempts to execute a switching order on a connection that became faulted after approval. What happens?
**Simple answer:** `validate_switching_operation()` rejects the execution (`400 Bad Request`), marks the plan `rejected`, and logs a `REJECTED` entry in `ControlAuditLog`.
**Detailed explanation:** Because safety validation runs independently at execution time, stale approvals cannot energize a faulted line.
**Our implementation:** `execute_restoration_plan()` in `modules/restoration/services.py` + `modules/audit/safety.py` (tested in `test_safety_validator_rejects_faulted_switch_on_execute`).
**Possible follow-up:** Why is the `ControlAuditLog` row still in the database after the `400` error? -> Because `execute_restoration_plan` does not wrap the validation rejection in a rolled-back transaction.
**Common mistake:** Assuming "approved" means "guaranteed safe forever."

### Q60. Forecasting is triggered when only 12 hours of meter readings exist. What happens?
**Simple answer:** `build_lag_features()` raises `InsufficientHistoryError`, and `POST /api/forecasts/generate/` returns `400 Bad Request` explaining that 48 hourly intervals are required.
**Detailed explanation:** We never fabricate dummy predictions when data is insufficient.
**Our implementation:** `apps/api/modules/forecasting/services.py` and `views.py`.
**Possible follow-up:** Why 48 hours? -> 24 hours for `lag_24h` + 24 hours for chronological train/test evaluation.
**Common mistake:** Returning synthetic random numbers as a "forecast."

### Q61. A `Customer`-role user tries to access `/api/grid/substations/` or `/api/customers/1/bills/`. What happens?
**Simple answer:** `IsInternalGridUser` denies access with HTTP `403 Forbidden`.
**Detailed explanation:** In Phase 2/3, all internal utility endpoints require an internal role (`Administrator`, `Grid Operator`, `Grid Planner`, `Forecast Analyst`, `Demand Response Manager`).
**Our implementation:** `apps/api/modules/identity/permissions.py`.
**Possible follow-up:** How would you add a customer self-service bill portal in Phase 4? -> Add a dedicated permission checking `request.user` ownership of that `Customer` record.
**Common mistake:** Leaving endpoints open with `AllowAny` during development and forgetting to lock them down.

### Q62. A battery has 25 kWh SoC, and an operator requests a 40 kW discharge for 1 hour (40 kWh). What happens?
**Simple answer:** `validate_der_dispatch()` rejects it (`400 Bad Request`: insufficient battery energy), records a `rejected` `DERDispatch`, and logs `REJECTED` in `ControlAuditLog`.
**Detailed explanation:** The battery's `state_of_charge_kwh` remains untouched at `25.00 kWh`.
**Our implementation:** `validate_der_dispatch()` in `modules/audit/safety.py` (tested in `test_der.py`).
**Possible follow-up:** What if requested power exceeds `rated_power_kw`? -> Rejected with "Power limit violation".
**Common mistake:** Allowing `state_of_charge_kwh` to become negative.

### Q63. PostgreSQL becomes unavailable while `consume_meter_events` is reading from Redpanda. What happens?
**Simple answer:** `DatabaseError` is caught, logged, and re-raised **without** committing the Kafka offset, so the message stays in Redpanda for retry when PostgreSQL recovers.
**Detailed explanation:** Meanwhile, `/api/system/status/` reports `database: unhealthy`.
**Our implementation:** `apps/api/modules/meters/management/commands/consume_meter_events.py`.
**Possible follow-up:** Why not commit the offset and move on? -> Committing on DB failure would permanently lose meter data.
**Common mistake:** Catching `Exception` broadly and committing the offset anyway.
