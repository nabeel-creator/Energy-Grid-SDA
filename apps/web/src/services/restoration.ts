import { apiRequest } from "@/lib/api-client";
import type { PaginatedResponse, RestorationPlanItem } from "@/types/api";

export function listRestorationPlans(
  outageId?: number,
): Promise<PaginatedResponse<RestorationPlanItem>> {
  const qs = outageId ? `?outage=${outageId}` : "";
  return apiRequest<PaginatedResponse<RestorationPlanItem>>(
    `/api/restoration/plans/${qs}`,
  );
}

export function generateRestorationPlan(
  outageId: number,
  algorithm: "both" | "greedy" | "ortools" = "both",
): Promise<RestorationPlanItem[]> {
  return apiRequest<RestorationPlanItem[]>(
    `/api/outages/${outageId}/restoration-plan/`,
    {
      method: "POST",
      body: JSON.stringify({ algorithm }),
    },
  );
}

export function approveRestorationPlan(planId: number): Promise<RestorationPlanItem> {
  return apiRequest<RestorationPlanItem>(`/api/restoration/plans/${planId}/approve/`, {
    method: "POST",
  });
}

export function executeRestorationPlan(planId: number): Promise<RestorationPlanItem> {
  return apiRequest<RestorationPlanItem>(`/api/restoration/plans/${planId}/execute/`, {
    method: "POST",
  });
}
