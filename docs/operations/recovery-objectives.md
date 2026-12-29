# Recovery Objectives (RPO / RTO) — Template

**Status:** Draft (Template)

| Component | Target RPO | Target RTO | Notes |
|---|---|---|---|
| PostgreSQL + TimescaleDB | <!-- TODO(Phase 1) --> | <!-- TODO(Phase 1) --> | Persistent volume `postgres_data` |
| Redpanda Event Log | <!-- TODO(Phase 1) --> | <!-- TODO(Phase 1) --> | Persistent volume `redpanda_data` |
| Redis Cache | N/A (ephemeral) | <!-- TODO(Phase 1) --> | Rebuilt from PostgreSQL/TimescaleDB |
