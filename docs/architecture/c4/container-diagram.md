# C4 Level 2 — Container Diagram

**Status:** Draft (Template)

## Containers
- **Web App (`apps/web`)**: Next.js + TypeScript + Tailwind CSS
- **API Modular Monolith (`apps/api`)**: Django + DRF + NetworkX
- **Async Workers (`workers/`)**: Meter ingestion, forecasting, outage, demand response
- **Event Broker**: Redpanda (Kafka-compatible)
- **Primary & Time-Series DB**: PostgreSQL + TimescaleDB
- **Cache**: Redis
- **Control Simulator (`simulators/scada_simulator`)**: Isolated on `control_sim_net`

```mermaid
flowchart TB
    Web["Next.js Web App"] --> API["Django Modular Monolith API"]
    API --> PG["PostgreSQL + TimescaleDB"]
    API --> Redis["Redis Cache"]
    API --> RP["Redpanda Broker"]
    RP --> Workers["Async Processing Workers"]
    Workers --> PG
    API -.->|"Isolated control_sim_net"| ScadaSim["SCADA Control Simulator"]
```
