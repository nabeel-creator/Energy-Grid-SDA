# Deployment Diagram

**Status:** Draft (Template)

## Docker Compose Topology
- **`app_net` (bridge)**: `web`, `api`, `postgres`, `redpanda`, `redis`, `prometheus`, `grafana`
- **`control_sim_net` (internal bridge)**: `scada-simulator`, `api` (boundary)

<!-- TODO(Phase 1): Add full deployment node diagram and resource sizing notes. -->
