# Viva Section F — Security & Reliability (Q39–Q45)

### Q39. What is the difference between Authentication and Authorization in your API?
**Simple answer:** Authentication verifies *who* the user is (JWT token); Authorization verifies *what* they can do (`IsInternalGridUser` / `IsAdministrator` Django Group checks).
**Detailed explanation:** An unauthenticated user gets `401 Unauthorized`; an authenticated `Customer` user calling `/api/grid/substations/` gets `403 Forbidden`.
**Our implementation:** `config/settings/base.py` (`JWTAuthentication`) and `modules/identity/permissions.py`.
**Possible follow-up:** How long is the JWT access token valid? -> `60` minutes (`ACCESS_TOKEN_LIFETIME`), with `1` day refresh (`REFRESH_TOKEN_LIFETIME`).
**Common mistake:** Confusing HTTP `401` and `403`.

### Q40. Why do you have an Independent Safety Validation service (`modules/audit/safety.py`)?
**Simple answer:** Defense in depth—control actions must never blindly trust the restoration planner or DER UI; an independent gate validates every rule and logs every decision.
**Detailed explanation:** Even if a `GridConnection` becomes faulted *after* a `RestorationPlan` was approved, `validate_switching_operation()` catches it at execution time and blocks it (`400 Bad Request` + `ControlAuditLog` `REJECTED`).
**Our implementation:** `validate_switching_operation()` and `validate_der_dispatch()` in `apps/api/modules/audit/safety.py`.
**Possible follow-up:** Can a rejected safety decision be erased by transaction rollback? -> No; `execute_restoration_plan` records the `ControlAuditLog` outside the switching atomic block.
**Common mistake:** Validating only at plan-creation time and skipping validation at execution time.

### Q41. How is the simulated SCADA environment isolated from the business network?
**Simple answer:** `scada-simulator` runs on an internal Docker bridge network (`control_sim_net`, `internal: true`) with zero exposed host ports.
**Detailed explanation:** External browsers and `web` cannot reach `scada-simulator`; only `api` bridges `app_net` and `control_sim_net` after safety validation passes.
**Our implementation:** `docker-compose.yml` and `simulators/scada_simulator/server.py`.
**Possible follow-up:** Can `scada-simulator` reach the internet? -> No, `internal: true` blocks external routing.
**Common mistake:** Exposing `8090:8090` on `scada-simulator` in `docker-compose.yml`.

### Q42. How are secrets and credentials managed?
**Simple answer:** Via environment variables documented in `.env.example`, with `.env` excluded in `.gitignore`.
**Detailed explanation:** `DJANGO_SECRET_KEY`, `POSTGRES_PASSWORD`, and `GRAFANA_ADMIN_PASSWORD` are never hardcoded in Git.
**Our implementation:** `.env.example`, `.gitignore`, and `apps/api/config/settings/base.py`.
**Possible follow-up:** What happens in `settings/production.py`? -> `DEBUG = False`, `X_FRAME_OPTIONS = "DENY"`, `SESSION_COOKIE_HTTPONLY = True`, `CSRF_COOKIE_HTTPONLY = True`.
**Common mistake:** Committing `.env` with real passwords to GitHub.

### Q43. What threats does your STRIDE threat model cover?
**Simple answer:** Spoofing, Tampering, Repudiation, Information Disclosure, Denial of Service, and Elevation of Privilege across our 3 trust boundaries.
**Detailed explanation:** Mitigated via JWT + RBAC (`identity`), Pydantic + idempotency (`meters`), immutable `ControlAuditLog` (`audit`), `.gitignore`/network isolation, pagination/broker buffering, and the independent safety gate.
**Our implementation:** `docs/security/stride-threat-model.md`.
**Possible follow-up:** Which STRIDE category does `ControlAuditLog` primarily address? -> Repudiation (non-repudiation of operator control actions).
**Common mistake:** Thinking STRIDE is only about passwords.

### Q44. How are Prometheus and Grafana integrated?
**Simple answer:** Under an optional Docker Compose `monitoring` profile (`--profile monitoring`), Prometheus scrapes `api:8000/metrics` and `redpanda:9644/public_metrics`, and Grafana provisions Prometheus as its default datasource.
**Detailed explanation:** Keeping monitoring in a profile keeps the core stack lightweight during normal development.
**Our implementation:** `docker-compose.yml` and `infrastructure/monitoring/`.
**Possible follow-up:** Is the Django `/metrics` endpoint already implemented? -> No, `prometheus.yml` has the scrape target configured, while exposing Django `/metrics` via `django-prometheus` is a Phase 4 item.
**Common mistake:** Claiming Grafana dashboards are already populated with live data without verifying.

### Q45. How do you ensure reproducibility in local development and CI?
**Simple answer:** Pinned Docker image tags, `requirements/base.txt` + `dev.txt`, `pyproject.toml` (Ruff + pytest), and GitHub Actions CI.
**Detailed explanation:** `.github/workflows/ci.yml` runs `ruff check .`, `manage.py check`, `pytest`, `npm run lint`, `npm run typecheck`, `npm run build`, and `docker compose config -q`.
**Our implementation:** `.github/workflows/ci.yml`, `pyproject.toml`, `docker-compose.yml`.
**Possible follow-up:** Why avoid `latest` Docker tags? -> `latest` can silently break builds when upstream images change.
**Common mistake:** Using unpinned `python:latest` or `postgres:latest`.
