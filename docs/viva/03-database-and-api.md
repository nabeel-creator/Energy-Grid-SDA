# Viva Section C — Database and API (Q16–Q23)

### Q16. Why do you use `DecimalField` instead of `FloatField` for kWh and currency?
**Simple answer:** Binary floating-point numbers (`float`) introduce representation errors (like `0.1 + 0.2 != 0.3`), whereas `Decimal` gives exact base-10 arithmetic.
**Detailed explanation:** Financial billing (`Tariff.rate_per_kwh`, `Bill.total_amount`) and electrical quantities (`energy_kwh`, `capacity_mw`) require exact rounding (`quantize(Decimal("0.01"))`).
**Our implementation:** `apps/api/modules/assets/models.py`, `meters/models.py`, `billing/models.py`.
**Possible follow-up:** How does OR-Tools CP-SAT handle `Decimal` kW values? -> CP-SAT requires integers, so we scale kW by `100` (`int(demand_kw * 100)`).
**Common mistake:** Saying `DecimalField` is used only for formatting.

### Q17. How do you prevent accidental deletion of a Substation that still has Feeders?
**Simple answer:** Foreign keys use `on_delete=models.PROTECT`, and `ProtectedDeleteMixin` catches `ProtectedError` to return `409 Conflict`.
**Detailed explanation:** Rather than cascading deletes that would wipe out feeders, transformers, customers, and readings, `PROTECT` preserves referential integrity.
**Our implementation:** `ProtectedDeleteMixin` in `apps/api/modules/assets/views.py`.
**Possible follow-up:** Which HTTP status code is returned? -> `409 Conflict` (tested in `test_assets.py`).
**Common mistake:** Saying `CASCADE` is used on `Substation -> Feeder`.

### Q18. What is the role of DRF Serializers in your API?
**Simple answer:** Serializers validate incoming JSON payloads, enforce field constraints (e.g., `min_value=Decimal("0")`), and convert Django model instances to JSON.
**Detailed explanation:** For example, `MeterReadingIngestSerializer` validates `meter_id`, non-negative `energy_kwh`, and `reading_timestamp` before publishing to Redpanda.
**Our implementation:** `serializers.py` in each module under `apps/api/modules/`.
**Possible follow-up:** Why use `Serializer` instead of `ModelSerializer` for `MeterReadingIngestSerializer`? -> Because `POST /api/meters/readings/` publishes to Redpanda rather than saving directly to the DB.
**Common mistake:** Saying serializers execute SQL migrations.

### Q19. How does PostgreSQL + TimescaleDB support time-series meter data?
**Simple answer:** PostgreSQL stores relational assets and `MeterReading` rows, while TimescaleDB (`init-timescaledb.sql`) enables time-partitioned hypertables for fast time-range queries.
**Detailed explanation:** `MeterReading.reading_timestamp` has `db_index=True` and allows out-of-order arrival without assuming monotonic timestamps.
**Our implementation:** `infrastructure/database/init-timescaledb.sql` and `apps/api/modules/meters/models.py`.
**Possible follow-up:** Why allow out-of-order `reading_timestamp`? -> Smart meters can buffer readings during network drops and transmit older timestamps later.
**Common mistake:** Rejecting a reading just because its `reading_timestamp` is earlier than the last stored row.

### Q20. How do you ensure database consistency when multiple records are updated together?
**Simple answer:** We wrap multi-step writes in `@transaction.atomic` so either all changes commit or all roll back.
**Detailed explanation:** Examples include `report_and_correlate_outage` (updating asset status + creating `Outage` + bulk-creating `OutageAffectedCustomer`) and `generate_customer_bill` (superseding old bill + creating new revision).
**Our implementation:** `modules/outages/services.py`, `modules/billing/services.py`, `modules/der/services.py`.
**Possible follow-up:** Why is `execute_restoration_plan` NOT wrapped in one outer `transaction.atomic()`? -> So that a `REJECTED` decision in `ControlAuditLog` is committed and preserved even when `SafetyValidationError` aborts execution!
**Common mistake:** Wrapping audit logging inside a rolled-back transaction.

### Q21. How does pagination work on list endpoints?
**Simple answer:** DRF uses `StandardResultsSetPagination` with a default `page_size` of `50` and a maximum of `200`.
**Detailed explanation:** This prevents unbounded `SELECT *` queries from returning thousands of rows in one HTTP response.
**Our implementation:** `apps/api/common/pagination.py` configured in `config/settings/base.py`.
**Possible follow-up:** What JSON keys does a paginated response contain? -> `count`, `next`, `previous`, and `results`.
**Common mistake:** Saying pagination is handled only on the frontend.

### Q22. How is `MeterReading` filtered in `GET /api/meters/readings/`?
**Simple answer:** By `meter` ID, `date_from`, and `date_to` query parameters.
**Detailed explanation:** `MeterReadingListCreateView.get_queryset()` parses ISO datetimes or `YYYY-MM-DD` dates into UTC-aware `datetime` bounds using `datetime.combine(..., tzinfo=UTC)`.
**Our implementation:** `apps/api/modules/meters/views.py`.
**Possible follow-up:** Why convert `date` to UTC-aware `datetime`? -> Because `USE_TZ = True` in Django; naive dates trigger `RuntimeWarning` and timezone mismatches.
**Common mistake:** Comparing naive date strings directly to timezone-aware `DateTimeField`s.

### Q23. Why does `Bill` have `unique_together` on `(customer, billing_period_start, billing_period_end, revision_number)`?
**Simple answer:** It guarantees two active bills with the same revision number can never be created for the same customer and billing period.
**Detailed explanation:** When corrected readings arrive, the previous bill is marked `superseded` and a new revision (`revision_number + 1`) is issued cleanly.
**Our implementation:** `Bill.Meta` in `apps/api/modules/billing/models.py`.
**Possible follow-up:** What happens if you call `POST /api/billing/generate/` twice with identical readings? -> It returns the existing bill (`200 OK`, `created: false`).
**Common mistake:** Overwriting or deleting old bill records instead of keeping revision history.
