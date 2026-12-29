# Full Live Demonstration Script (15–20 Minutes)

## Pre-Demo Setup
```bash
cp .env.example .env
docker compose up --build -d
docker compose exec api python manage.py migrate
docker compose exec api python manage.py setup_roles
docker compose exec api python manage.py createsuperuser
docker compose exec api python manage.py seed_demo_data
```

## Step-by-Step Storyline
1. **Introduce Platform & Health:** Open `http://localhost:3000/login`. Note the green *Simulated Academic Environment Only* banner.
2. **Log In as Grid Operator / Admin:** Sign in -> Overview Dashboard (`/`) loads counts (`2` substations, `4` feeders, `8` transformers, `40` customers, `40` active meters).
3. **Grid Assets (`/assets`):** Switch tabs across Substations, Feeders, Transformers, and Customers; demonstrate search/status filter.
4. **Grid Topology (`/topology`):** Show the NetworkX-backed `Substation -> Feeder -> Transformer -> Customer` hierarchy.
5. **Generate Smart Meter Readings:**
   ```bash
   docker compose exec api python manage.py simulate_meter_readings --count 100 --seed 42
   ```
   - *Internal:* `publish_meter_reading_event` sends JSON to Redpanda `meter.readings.v1`; `meter-consumer` persists to PostgreSQL and commits offsets manually.
   - *Screen:* Refresh `/readings` and `/` to show updated counts and readings.
6. **Load Forecasting (`/forecasting`):** Click **Generate 24h Forecast** (requires >= 48 hourly intervals). Explain chronological 80/20 split, baseline vs `RandomForestRegressor`, and MAE/RMSE/MAPE.
   - *Fallback:* If fewer than 48 hourly intervals exist, explain the explicit `400` message (`InsufficientHistoryError`)—we never fake forecasts.
7. **Simulate Feeder Fault (`/outages`):** Select an active feeder, click **Simulate Fault**. Show affected customer count and click **View Customers**.
8. **Restoration Planning (`/restoration`):** Select the outage, click **Generate Greedy + OR-Tools Plans**. Compare restored customers, demand kW, switching count, and `0` capacity violations.
9. **Approve, Safety Validate & Execute (`/restoration`):** Click **Approve Plan**, then **Validate & Execute (Simulated)**. Explain `validate_switching_operation` and `ControlAuditLog`.
10. **DER Management (`/der`):** Register a Solar PV unit and a Battery unit, simulate noon clear-sky solar generation, and test battery charge/discharge.
11. **Demand Response (`/demand-response`):** Schedule an event, click **Allocate & Activate**, inspect `0.00%` fairness spread and participant allocations.
12. **Tariff & Billing (`/billing`):** Create a tariff, generate a customer bill, and explain idempotency + revisioned recalculation (`v1 -> v2`).
13. **System Status (`/status`):** Show live PostgreSQL, Redpanda, and `meter-consumer` health.
