import { apiRequest } from "@/lib/api-client";
import type { DashboardSummary, SystemStatusResponse } from "@/types/api";

export function fetchDashboardSummary(): Promise<DashboardSummary> {
  return apiRequest<DashboardSummary>("/api/dashboard/summary/");
}

export function fetchSystemStatus(): Promise<SystemStatusResponse> {
  return apiRequest<SystemStatusResponse>("/api/system/status/");
}
