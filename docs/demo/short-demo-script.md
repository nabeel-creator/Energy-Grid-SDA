# Short Demonstration Script (5–7 Minutes)

Use this condensed script when presentation time is limited:

1. **Overview & Login (1 min):** Log in at `http://localhost:3000/login`, show `/` KPI cards and `/status` live dependency checks.
2. **Topology & Meter Pipeline (1.5 min):** Show `/topology`, run `simulate_meter_readings --count 50 --seed 42`, refresh `/readings` to prove Redpanda -> `meter-consumer` -> PostgreSQL ingestion.
3. **Outage + OR-Tools Restoration + Safety Gate (2 min):** On `/outages`, fault `FDR-DEMO-01` -> show affected customers -> on `/restoration`, generate Greedy vs OR-Tools plans -> Approve -> Validate & Execute.
4. **DER / DR / Billing Quick Tour (1.5 min):** Briefly show `/der`, `/demand-response` (`fairness_spread_pct`), and `/billing` revisioned bill output.
