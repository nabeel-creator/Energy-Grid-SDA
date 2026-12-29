# End-to-End Request Walkthrough: Restoration Execution

Tracing `POST /api/restoration/plans/{id}/execute/` from browser click to database & simulator:

1. **Frontend (`apps/web/src/app/restoration/page.tsx`):** User clicks *Validate & Execute (Simulated)* -> calls `executeRestorationPlan(planId)` in `src/services/restoration.ts`.
2. **API Client (`src/lib/api-client.ts`):** Sends `POST` with `Authorization: Bearer <access_token>`.
3. **Django Routing (`apps/api/config/urls.py` -> `modules/restoration/urls.py`):** Routes to `RestorationPlanExecuteView.post()`.
4. **Auth & RBAC:** `JWTAuthentication` authenticates user; `IsInternalGridUser` confirms internal group membership.
5. **View (`modules/restoration/views.py`):** Fetches `RestorationPlan`, calls `execute_restoration_plan(plan_id=pk, user=request.user)`.
6. **Service (`modules/restoration/services.py`):**
   - Verifies `plan.status == "approved"`.
   - For each `SwitchingOrder`, calls `validate_switching_operation(...)` in `modules/audit/safety.py`.
   - Safety validator checks `SIMULATION_MODE`, switch operability, `conn.is_faulted == False`, capacity, and substation path, then writes `ControlAuditLog(decision="approved"|"rejected")`.
   - If rejected, marks plan `rejected` and raises `SafetyValidationError` (`400 Bad Request`), preserving the `ControlAuditLog` row.
   - If approved, notifies `scada-simulator` on `control_sim_net`, sets `switch.is_closed = True`, marks `plan.status = "executed"`, and resolves the `Outage` if no affected customers remain unreachable.
