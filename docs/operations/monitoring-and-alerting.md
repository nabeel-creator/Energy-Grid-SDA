# Monitoring and Alerting — Template

**Status:** Draft (Template)

## Stack
- **Prometheus**: Scrapes `api:8000/metrics` and `redpanda:9644/public_metrics` (`infrastructure/monitoring/prometheus/prometheus.yml`).
- **Grafana**: Provisioned with Prometheus datasource (`infrastructure/monitoring/grafana/provisioning/`).

## Planned Dashboards & Alerts
<!-- TODO(Phase 1+): Define Grafana dashboard JSONs and Prometheus alert rules for ingestion lag, DB health, and error rates. -->
