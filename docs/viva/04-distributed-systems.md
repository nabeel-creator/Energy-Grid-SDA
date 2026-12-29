# Viva Section D — Distributed Systems Concepts (Q24–Q30)

### Q24. What is Redpanda and why is it used here?
**Simple answer:** Redpanda is a Kafka-compatible event broker used to stream `meter.readings.v1` events between the Django ingestion API and the background consumer.
**Detailed explanation:** It provides Kafka protocol compatibility (`confluent-kafka` client) in a single lightweight container without requiring ZooKeeper.
**Our implementation:** `redpanda` service in `docker-compose.yml` (`redpandadata/redpanda:v24.2.12`) and `apps/api/modules/meters/kafka.py`.
**Possible follow-up:** Does the API wait for broker acknowledgment? -> Yes, `producer.flush(timeout=5.0)` with `acks="all"` before returning `202 Accepted`.
**Common mistake:** Calling Redpanda a relational database.

### Q25. What is a Kafka offset, and why did you disable `auto.commit`?
**Simple answer:** An offset is a consumer's position in a topic partition; disabling `auto.commit` ensures we only mark a message as processed after PostgreSQL saves it.
**Detailed explanation:** With `enable.auto.commit=False`, if the consumer crashes before `process_meter_reading_event` finishes, Redpanda redelivers the uncommitted message on restart.
**Our implementation:** `apps/api/modules/meters/management/commands/consume_meter_events.py`.
**Possible follow-up:** What happens if the consumer crashes *after* saving to PostgreSQL but *before* `consumer.commit()`? -> Redpanda redelivers it, and our `event_id` uniqueness check prevents a duplicate row!
**Common mistake:** Enabling `auto.commit` and risking data loss on crash.

### Q26. What is idempotency, and how is it implemented for meter readings?
**Simple answer:** Idempotency means processing the same event multiple times has the same effect as processing it once.
**Detailed explanation:** Every event carries a UUID `event_id` (`unique=True` on `MeterReading`). `process_meter_reading_event` catches `IntegrityError` inside `transaction.atomic()` and skips duplicates cleanly.
**Our implementation:** `process_meter_reading_event()` in `apps/api/modules/meters/services.py`.
**Possible follow-up:** How do you distinguish a duplicate delivery from a late reading? -> A late reading has a *new* `event_id` and an older `reading_timestamp`; a duplicate has the *same* `event_id`.
**Common mistake:** Deduplicating by `(meter_id, reading_timestamp)` alone, which could block legitimate corrections or updates.

### Q27. What happens in `POST /api/meters/readings/` if Redpanda is down?
**Simple answer:** `publish_meter_reading_event` raises `BrokerUnavailableError`, and the API returns `503 Service Unavailable`.
**Detailed explanation:** We never return `202 Accepted` unless the broker actually acknowledges the message.
**Our implementation:** `MeterReadingListCreateView.post()` in `apps/api/modules/meters/views.py`.
**Possible follow-up:** How is this verified in tests? -> `test_meter_ingestion_endpoint_publishes_to_redpanda_and_handles_errors` mocks a failing producer and asserts `503`.
**Common mistake:** Silently swallowing broker errors and returning `202`.

### Q28. How does `/api/system/status/` check Redpanda and the consumer?
**Simple answer:** It queries `AdminClient.list_topics()` and `describe_consumer_groups(["meter-ingestion-consumer"])` live rather than checking `.env` config.
**Detailed explanation:** If Redpanda is unreachable, both `redpanda` and `meter_consumer` report `unhealthy`. If Redpanda is up but no consumer is connected, `meter_consumer` reports `degraded`.
**Our implementation:** `SystemStatusView` in `apps/api/common/dashboard_views.py`.
**Possible follow-up:** Why is live probing important? -> Configuration existing in `.env` does not mean a service is actually running.
**Common mistake:** Hardcoding `"status": "healthy"` in status endpoints.

### Q29. What are the known failure-handling limitations of your Phase 2/3 consumer?
**Simple answer:** There is no Dead-Letter Queue (DLQ) yet; malformed JSON/validation errors are logged and their offset is committed so the consumer doesn't stall.
**Detailed explanation:** Transient `DatabaseError` stops the consumer without committing the offset so the message can be retried after DB recovery.
**Our implementation:** Documented in the docstring of `consume_meter_events.py`.
**Possible follow-up:** How would you improve this in Phase 4? -> Publish invalid payloads to a `meter.readings.dlq.v1` topic.
**Common mistake:** Pretending a DLQ is already implemented.

### Q30. What is the purpose of `packages/event_contracts/`?
**Simple answer:** It defines versioned Pydantic event schemas (`EventEnvelope`, `MeterReadingEventV1`) shared across the monorepo.
**Detailed explanation:** Contracts enforce `is_simulated: Literal[True]`, non-negative `reading_kwh`, `schema_version`, and `idempotency_key`.
**Our implementation:** `packages/event_contracts/envelope.py` tested by `tests/contract/test_event_contracts_smoke.py`.
**Possible follow-up:** Why version event contracts (`v1`)? -> So producers and consumers can evolve schemas without breaking older consumers.
**Common mistake:** Changing event fields without versioning.
