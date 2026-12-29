# Viva Section G — Code-Level Questions (Q46–Q53)

### Q46. What does `process_meter_reading_event()` in `modules/meters/services.py` do?
**Simple answer:** It validates a consumed Kafka payload using `MeterReadingIngestSerializer` and saves a `MeterReading` inside `transaction.atomic()`, returning `(None, False)` if `event_id` already exists.
**Detailed explanation:** Using `IntegrityError` on the DB unique constraint guarantees atomicity even under concurrent consumers.
**Our implementation:** `apps/api/modules/meters/services.py`.
**Possible follow-up:** Why check `if "event_id" not in payload` first? -> Because `MeterReadingIngestSerializer` defaults `event_id` to `uuid.uuid4` for API ingestion, whereas consumer events must already carry an `event_id`.
**Common mistake:** Calling `MeterReading.objects.filter(event_id=...).exists()` without a DB unique constraint (race condition).

### Q47. What does `build_grid_topology_graph()` in `modules/topology/services.py` do?
**Simple answer:** It loads `Substation`, `Feeder`, `Transformer`, `Customer`, and `GridConnection` records from PostgreSQL and builds an undirected `nx.Graph`.
**Detailed explanation:** Accepts `active_only` and `include_open_connections` flags so the same function serves both the visualization endpoint (`GET /api/grid/topology/`) and BFS outage detection (`active_only=True`).
**Our implementation:** `apps/api/modules/topology/services.py`.
**Possible follow-up:** How are node IDs formatted? -> `"substation-{id}"`, `"feeder-{id}"`, `"transformer-{id}"`, `"customer-{id}"`.
**Common mistake:** Duplicating graph-building code in `outages` and `restoration`.

### Q48. Why does `DERUnitSerializer.validate()` check `battery_capacity_kwh`?
**Simple answer:** Solar units do not have a battery capacity, whereas Battery units require a positive `battery_capacity_kwh` so SoC limits can be enforced.
**Detailed explanation:** Enforcing this at serializer validation returns a clear `400 Bad Request` before saving an invalid battery unit.
**Our implementation:** `apps/api/modules/der/serializers.py`.
**Possible follow-up:** What happens if you try to dispatch `charge` on a `solar` unit? -> `validate_der_dispatch()` rejects it (`400 Bad Request`) and logs to `ControlAuditLog`.
**Common mistake:** Letting a battery be created with `battery_capacity_kwh = None`.

### Q49. What does `ProtectedDeleteMixin` in `modules/assets/views.py` do?
**Simple answer:** It catches Django's `ProtectedError` on `DELETE` requests and returns HTTP `409 Conflict` with a clear JSON message instead of a `500` error.
**Detailed explanation:** Used by `SubstationViewSet`, `FeederViewSet`, `TransformerViewSet`, `CustomerViewSet`, and `MeterViewSet`.
**Our implementation:** `apps/api/modules/assets/views.py`.
**Possible follow-up:** Why not return `400`? -> `409 Conflict` accurately describes a resource state conflict (dependent children exist).
**Common mistake:** Letting `ProtectedError` bubble up as an unhandled `500 Internal Server Error`.

### Q50. How does `apiRequest<T>()` in `apps/web/src/lib/api-client.ts` handle expired JWT tokens?
**Simple answer:** If a request returns `401` and a refresh token exists, it calls `/api/auth/token/refresh/`, stores the new access token, and retries the request once.
**Detailed explanation:** If refresh fails, it clears `localStorage` tokens so `AppShell` prompts the user to sign in again.
**Our implementation:** `tryRefreshToken()` and `apiRequest()` in `apps/web/src/lib/api-client.ts`.
**Possible follow-up:** Why pass `cache: "no-store"` to `fetch`? -> To ensure operational dashboards always show live backend state.
**Common mistake:** Caching authenticated API responses in Next.js fetch cache.

### Q51. What does `generate_customer_bill()` in `modules/billing/services.py` do?
**Simple answer:** It sums `MeterReading.energy_kwh` for the billing period, multiplies by `tariff.rate_per_kwh`, adds `fixed_charge`, and creates a new `Bill` revision only if the total changed.
**Detailed explanation:** If a prior bill exists with identical consumption and tariff, it returns `(latest, False)` (`200 OK`) to prevent duplicate charges.
**Our implementation:** `apps/api/modules/billing/services.py`.
**Possible follow-up:** What happens to the old bill when a new revision is created? -> Its `status` is updated to `BillStatus.SUPERSEDED`.
**Common mistake:** Mutating the old bill in place and losing audit history.

### Q52. What does `seed_demo_data` create, and how is it idempotent?
**Simple answer:** It creates `2` substations, `4` feeders, `8` transformers, `40` customers, and `40` meters using `get_or_create` inside `@transaction.atomic`.
**Detailed explanation:** Running it multiple times leaves counts unchanged; passing `--reset` explicitly clears existing grid assets and readings first.
**Our implementation:** `apps/api/modules/assets/management/commands/seed_demo_data.py`.
**Possible follow-up:** Why is idempotency important for seed commands? -> Operators or Docker startup scripts can run it safely without duplicating data.
**Common mistake:** Using `.create()` unconditionally in seed scripts.

### Q53. How does `OutageCreateSerializer` validate targets?
**Simple answer:** It ensures **exactly one** of `substation`, `feeder`, `transformer`, or `connection` is provided (`sum(...) == 1`).
**Detailed explanation:** Paired with `Outage.clean()` at the model level, this prevents ambiguous outages targeting zero or multiple assets.
**Our implementation:** `apps/api/modules/outages/serializers.py` and `models.py`.
**Possible follow-up:** What if `fault_type` is omitted in `POST /api/outages/`? -> `infer_fault_type()` automatically picks the matching `FaultType`.
**Common mistake:** Allowing an outage with all four foreign keys set to `null`.
