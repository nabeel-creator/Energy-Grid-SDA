import { apiRequest } from "@/lib/api-client";
import type { DemandResponseEventItem, PaginatedResponse } from "@/types/api";

export function listDemandResponseEvents(): Promise<
  PaginatedResponse<DemandResponseEventItem>
> {
  return apiRequest<PaginatedResponse<DemandResponseEventItem>>(
    "/api/demand-response/events/",
  );
}

export function createDemandResponseEvent(payload: {
  title: string;
  start_time: string;
  end_time: string;
  target_reduction_kw: string;
}): Promise<DemandResponseEventItem> {
  return apiRequest<DemandResponseEventItem>("/api/demand-response/events/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function activateDemandResponseEvent(
  eventId: number,
): Promise<DemandResponseEventItem> {
  return apiRequest<DemandResponseEventItem>(
    `/api/demand-response/events/${eventId}/activate/`,
    { method: "POST" },
  );
}
