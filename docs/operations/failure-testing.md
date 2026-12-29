# Failure Testing Plan — Template

**Status:** Draft (Template)

## Scenarios to Validate
1. Redpanda broker temporary unavailability during meter ingestion.
2. Duplicate and out-of-order/corrected meter reading delivery.
3. Redis cache eviction or restart during topology queries.
4. Isolated `scada-simulator` unreachable from `api`.

<!-- TODO(Phase 1+): Implement automated chaos/failure tests under `tests/failure/`. -->
