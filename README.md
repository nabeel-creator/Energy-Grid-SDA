# National Energy Grid Management and Demand Response Platform

**Project Number:** 26  
**Course:** Software Design and Architecture (Capstone Project)  
**Status:** Phase 0 — Project Initialization & Architectural Scaffolding

---

## Overview

An academic, enterprise-style simulated electricity utility management platform demonstrating:

- Modular monolith backend architecture (Django + Django REST Framework) with asynchronous workers
- Event-driven smart meter ingestion via Redpanda (Kafka-compatible)
- Time-series storage with PostgreSQL + TimescaleDB
- Graph-based grid topology modelling with NetworkX
- Load forecasting (Scikit-learn) and constrained restoration optimization (Google OR-Tools)
- Isolated simulated control environment (no real SCADA or physical power grid connectivity)
- Modern operational and customer web dashboards (Next.js, React, TypeScript, Tailwind CSS)
- Observability with Prometheus and Grafana

> **Safety Notice:** This is a purely simulated academic system. It must **never** be connected to real electrical equipment, real SCADA infrastructure, production utility networks, or live operational data.

---

## Repository Structure

```text
├── apps/
│   ├── api/            # Django modular monolith backend
│   └── web/            # Next.js TypeScript frontend
├── workers/            # Asynchronous event-driven processing workers
├── packages/           # Shared domain models, event contracts, and utilities
├── simulators/         # Synthetic grid, meter, weather, and isolated SCADA simulators
├── optimization/       # OR-Tools restoration and demand allocation solvers
├── data/               # Synthetic datasets, fixtures, and generated test data
├── infrastructure/     # Dockerfiles, DB init scripts, Prometheus/Grafana, messaging
├── tests/              # Unit, integration, contract, E2E, load, failure, security tests
├── benchmarks/         # Performance benchmark suites
├── docs/               # Requirements, C4/UML/ADR architecture, security, operations
├── scripts/            # Developer and CI helper scripts
└── docker-compose.yml  # Local multi-container orchestration
```

---

## Quick Start (Docker Compose)

1. Copy the environment template:

```bash
cp .env.example .env
```

2. Start core services (PostgreSQL/TimescaleDB, Redpanda, Redis, Django API, Next.js Web):

```bash
docker compose up --build -d
```

3. Optionally start the monitoring stack (Prometheus & Grafana):

```bash
docker compose --profile monitoring up -d
```

4. Check service health:

```bash
docker compose ps
```

5. Stop all services:

```bash
docker compose --profile monitoring down
```

---

## Local Development & Verification

### Backend (`apps/api`)

```bash
cd apps/api
python -m venv .venv
# Activate venv, then:
pip install -r requirements/dev.txt
ruff check .
pytest
python manage.py check
```

### Frontend (`apps/web`)

```bash
cd apps/web
npm install
npm run lint
npm run typecheck
npm run build
```

---

## Documentation Index

- [Requirements](docs/requirements/project-proposal.md)
- [Architecture & ADRs](docs/architecture/adr/README.md)
- [API OpenAPI Specification](docs/api/openapi.yaml)
- [Security (STRIDE Threat Model)](docs/security/stride-threat-model.md)
- [Operations & Reliability](docs/operations/slos.md)
