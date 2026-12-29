import { apiRequest } from "@/lib/api-client";
import type { DERDispatchItem, DERUnitItem, PaginatedResponse } from "@/types/api";

export function listDERUnits(): Promise<PaginatedResponse<DERUnitItem>> {
  return apiRequest<PaginatedResponse<DERUnitItem>>("/api/der/units/");
}

export function createDERUnit(payload: {
  name: string;
  unit_type: "solar" | "battery";
  rated_power_kw: string;
  battery_capacity_kwh?: string;
  state_of_charge_kwh?: string;
  max_charge_kw?: string;
  max_discharge_kw?: string;
}): Promise<DERUnitItem> {
  return apiRequest<DERUnitItem>("/api/der/units/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function dispatchDERUnit(
  unitId: number,
  payload: {
    dispatch_type: "solar_generation" | "charge" | "discharge";
    requested_power_kw: string;
    duration_hours: string;
    simulated_weather: string;
    hour_of_day: number;
  },
): Promise<DERDispatchItem> {
  return apiRequest<DERDispatchItem>(`/api/der/units/${unitId}/dispatch/`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function listDERDispatches(): Promise<PaginatedResponse<DERDispatchItem>> {
  return apiRequest<PaginatedResponse<DERDispatchItem>>("/api/der/dispatches/");
}
