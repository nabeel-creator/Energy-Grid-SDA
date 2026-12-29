# STRIDE Threat Model (Template)

**Status:** Draft (Template)  
**Scope:** National Energy Grid Management and Demand Response Platform (Simulated Academic System)

## 1. Trust Boundaries
1. **Public / Browser → Next.js Web (`web`) & Django API (`api`)**
2. **Event Ingestion → Redpanda (`redpanda`) & Workers (`workers/`)**
3. **Business Application Network (`app_net`) → Isolated Control Simulator Network (`control_sim_net`)**

## 2. STRIDE Analysis Matrix

| Threat Category | Target Component | Potential Threat | Planned Mitigation | Status |
|---|---|---|---|---|
| **S**poofing | API & Meter Ingestion | Forged meter readings or unauthorized operator requests | JWT/Session auth, role-based access control (`identity`), signed/validated event envelopes | Planned |
| **T**ampering | Redpanda Events / TimescaleDB | Modified meter readings or switching commands in transit | Schema validation (Pydantic), idempotency keys, independent audit log (`audit`) | Planned |
| **R**epudiation | Control & Restoration Actions | Operator denies issuing a simulated switching/dispatch command | Immutable audit trail in `audit` module with actor, timestamp, and payload hash | Planned |
| **I**nformation Disclosure | `.env`, API responses, DB | Exposed credentials or internal topology details | `.env` excluded from Git, RBAC scoping, no host ports on `control_sim_net` | Partial (Phase 0) |
| **D**enial of Service | Meter Ingestion & API | Flood of synthetic readings overwhelming API or DB | Broker buffering (Redpanda), rate limiting, pagination, bounded worker concurrency | Planned |
| **E**levation of Privilege | Control Simulator Boundary | Customer account triggering restoration or DER dispatch | Strict RBAC separation, independent safety validation gate before `scada-simulator` | Planned |

<!-- TODO(Phase 1+): Expand per-endpoint and per-worker threat scenarios as features are implemented. -->
