# Viva Section B — Software Architecture (Q8–Q15)

### Q8. Why did you choose a Modular Monolith over 10 Microservices?
**Simple answer:** It gives us clean domain separation without the network latency, distributed transaction complexity, and DevOps overhead of 10 separate services.
**Detailed explanation:** Our 11 modules share core entities (`Customer`, `Feeder`, `MeterReading`) and use `@transaction.atomic` across module boundaries (e.g., `restoration` updating `GridSwitch` and `Outage`).
**Our implementation:** `apps/api/modules/*` inside one Django project (`apps/api/config/`).
**Possible follow-up:** When would you extract a module into a separate service? -> When one workload (like meter ingestion) has drastically different scaling or runtime requirements—which is why `consume_meter_events` already runs as a separate container (`meter-consumer`).
**Common mistake:** Saying microservices are always better or that a monolith cannot be modular.

### Q9. How does synchronous vs. asynchronous communication work in your architecture?
**Simple answer:** REST API queries and commands are synchronous HTTP; smart meter ingestion is asynchronous via Redpanda (`202 Accepted`).
**Detailed explanation:** When a meter reading is posted to `/api/meters/readings/`, the API validates it and publishes to Redpanda, returning `202` immediately. The `meter-consumer` process asynchronously persists it to PostgreSQL.
**Our implementation:** `MeterReadingListCreateView.post()` (`modules/meters/views.py`) and `consume_meter_events.py`.
**Possible follow-up:** Why not write directly to PostgreSQL in the API view? -> Decoupling via Redpanda buffers ingestion spikes and demonstrates event-driven architecture.
**Common mistake:** Saying the `202 Accepted` response means the reading is already in PostgreSQL.

### Q10. Why do you use NetworkX in memory instead of a graph database like Neo4j?
**Simple answer:** PostgreSQL is our single source of truth; NetworkX builds the graph in memory only when needed without adding another database to synchronize.
**Detailed explanation:** A distribution grid with substations, feeders, transformers, and customers fits easily in RAM, and `nx.bfs_tree` runs in milliseconds without dual-write consistency bugs.
**Our implementation:** `build_grid_topology_graph()` in `apps/api/modules/topology/services.py`.
**Possible follow-up:** What if the grid grew to 10 million nodes? -> Then caching the serialized graph in Redis or partitioning by substation region would be needed.
**Common mistake:** Claiming NetworkX persists data to disk on its own.

### Q11. Explain the C4 Container view of your system.
**Simple answer:** Next.js Web (`web`) -> Django API (`api`) -> PostgreSQL/TimescaleDB (`postgres`), Redis (`redis`), Redpanda (`redpanda`) -> Consumer (`meter-consumer`), plus isolated `scada-simulator` on `control_sim_net`.
**Detailed explanation:** All business containers communicate on `app_net`, while `scada-simulator` is isolated on `control_sim_net` (`internal: true`) with no host ports.
**Our implementation:** `docker-compose.yml` and `docs/architecture/c4/container-diagram.md`.
**Possible follow-up:** Which container bridges `app_net` and `control_sim_net`? -> Only `api`.
**Common mistake:** Saying `web` communicates directly with `scada-simulator` or `postgres`.

### Q12. Why do you separate `services.py` from `views.py`?
**Simple answer:** Views handle HTTP (parsing, auth, status codes), while `services.py` holds reusable business logic and algorithms that can also be called from management commands and tests.
**Detailed explanation:** For example, `report_and_correlate_outage()` is called by both `OutageListCreateView.post()` and the `simulate_fault` CLI command.
**Our implementation:** `modules/outages/services.py`, `modules/forecasting/services.py`, `modules/restoration/services.py`.
**Possible follow-up:** Do simple CRUD endpoints need a `services.py`? -> No; `assets` uses standard DRF `ModelViewSet` directly.
**Common mistake:** Putting OR-Tools or Scikit-learn training loops directly inside `views.py`.

### Q13. What is the role of Redis in your architecture?
**Simple answer:** Redis is configured as Django's cache backend (`django.core.cache.backends.redis.RedisCache`) for short-lived data.
**Detailed explanation:** In `docker-compose.yml`, Redis `7.4.2-alpine` runs with a `redis-cli ping` healthcheck; in `settings/test.py`, `LocMemCache` is used for fast isolated tests.
**Our implementation:** `CACHES` in `apps/api/config/settings/base.py`.
**Possible follow-up:** Is Redis used as the primary database? -> No, Redis is volatile cache; PostgreSQL is the persistent store.
**Common mistake:** Claiming Redis stores permanent meter readings or acts as the Kafka broker.

### Q14. How does the Next.js frontend communicate with Django?
**Simple answer:** Through a centralized typed `apiRequest<T>()` helper that attaches JWT Bearer tokens and handles automatic token refresh.
**Detailed explanation:** Feature services (`services/*.ts`) call `apiRequest()`, which targets `NEXT_PUBLIC_API_BASE_URL` and throws `ApiError` on non-2xx responses.
**Our implementation:** `apps/web/src/lib/api-client.ts` and `apps/web/src/types/api.ts`.
**Possible follow-up:** How does Next.js handle CORS? -> Django `django-cors-headers` allows `CORS_ALLOWED_ORIGINS` (default `http://localhost:3000`).
**Common mistake:** Saying Next.js Server Components query PostgreSQL directly.

### Q15. What happens if `SIMULATION_MODE` is changed to something other than `simulated`?
**Simple answer:** `assert_simulated_environment()` raises `RuntimeError`, and the independent safety validator rejects all switching and DER operations.
**Detailed explanation:** This is a code-level safety guardrail ensuring the academic platform can never be misconfigured to issue real control commands.
**Our implementation:** `packages/grid_domain/safety.py` and `apps/api/modules/audit/safety.py`.
**Possible follow-up:** Where is `assert_simulated_environment` tested? -> `tests/unit/test_simulation_boundary.py`.
**Common mistake:** Thinking `SIMULATION_MODE` is only a UI label.
