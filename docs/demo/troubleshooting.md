# Live Demonstration Troubleshooting Guide

| Symptom | Likely Cause | Fix / Fallback |
|---|---|---|
| `docker compose up` fails to connect | Docker Desktop daemon is not running | Start Docker Desktop, wait for engine ready, re-run `docker compose up --build -d` |
| `/api/meters/readings/` returns `503` | Redpanda is still booting or stopped | Check `docker compose ps`; wait for `neg-redpanda` healthy |
| Readings accepted (`202`) but not visible in `/readings` | `meter-consumer` not running or lagging | Check `docker compose logs meter-consumer`; restart with `docker compose restart meter-consumer` |
| `/forecasting` says 48 hourly intervals required | Demo readings all fell within last 2 hours | Explain `InsufficientHistoryError` behavior as a feature (no fake forecasts), or show `test_forecasting.py` output |
| Restoration plan shows `infeasible` | No open `GridConnection` + `GridSwitch` configured between feeders | Add a `GridConnection` + `GridSwitch` in Django Admin (`/admin/`) or explain why infeasible plans are never forced |
