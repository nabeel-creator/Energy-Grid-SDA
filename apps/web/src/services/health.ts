import { APP_ENV } from "@/lib/env";
import type { ApiHealthResponse } from "@/types/api";

export async function fetchApiHealth(): Promise<ApiHealthResponse> {
  const response = await fetch(`${APP_ENV.apiBaseUrl}/api/health/`, {
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`Health check failed with status ${response.status}`);
  }
  return (await response.json()) as ApiHealthResponse;
}
