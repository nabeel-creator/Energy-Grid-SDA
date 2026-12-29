import { apiRequest } from "@/lib/api-client";
import type { AffectedCustomerItem, OutageItem, PaginatedResponse } from "@/types/api";

export function listOutages(status?: string): Promise<PaginatedResponse<OutageItem>> {
  const qs = status ? `?status=${encodeURIComponent(status)}` : "";
  return apiRequest<PaginatedResponse<OutageItem>>(`/api/outages/${qs}`);
}

export function createOutage(payload: {
  feeder?: number;
  transformer?: number;
  severity: string;
  description?: string;
}): Promise<OutageItem> {
  return apiRequest<OutageItem>("/api/outages/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function fetchOutageAffectedCustomers(outageId: number): Promise<{
  outage_id: number;
  affected_customers_count: number;
  customers: AffectedCustomerItem[];
}> {
  return apiRequest(`/api/outages/${outageId}/affected-customers/`);
}
