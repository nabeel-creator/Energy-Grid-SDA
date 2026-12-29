import { apiRequest } from "@/lib/api-client";
import type { Meter, MeterReading, PaginatedResponse } from "@/types/api";

export function listMeters(params: { search?: string; status?: string } = {}) {
  const sp = new URLSearchParams();
  if (params.search) sp.set("search", params.search);
  if (params.status) sp.set("status", params.status);
  const qs = sp.toString();
  return apiRequest<PaginatedResponse<Meter>>(`/api/meters/${qs ? `?${qs}` : ""}`);
}

export function listMeterReadings(params: {
  meter?: string;
  date_from?: string;
  date_to?: string;
} = {}) {
  const sp = new URLSearchParams();
  if (params.meter) sp.set("meter", params.meter);
  if (params.date_from) sp.set("date_from", params.date_from);
  if (params.date_to) sp.set("date_to", params.date_to);
  const qs = sp.toString();
  return apiRequest<PaginatedResponse<MeterReading>>(
    `/api/meters/readings/${qs ? `?${qs}` : ""}`,
  );
}
