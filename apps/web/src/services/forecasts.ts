import { apiRequest } from "@/lib/api-client";
import type { ForecastEvaluationItem, LoadForecastItem, LoadForecastResponse } from "@/types/api";

export function fetchLoadForecasts(params: {
  target_scope?: "grid" | "feeder";
  feeder?: string;
} = {}): Promise<LoadForecastResponse> {
  const sp = new URLSearchParams();
  if (params.target_scope) sp.set("target_scope", params.target_scope);
  if (params.feeder) sp.set("feeder", params.feeder);
  const qs = sp.toString();
  return apiRequest<LoadForecastResponse>(`/api/forecasts/load/${qs ? `?${qs}` : ""}`);
}

export function generateLoadForecasts(payload: {
  target_scope: "grid" | "feeder";
  feeder_id?: number;
  horizon_hours?: number;
}): Promise<{
  baseline_evaluation: ForecastEvaluationItem;
  ml_evaluation: ForecastEvaluationItem;
  forecasts: LoadForecastItem[];
}> {
  return apiRequest("/api/forecasts/generate/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
