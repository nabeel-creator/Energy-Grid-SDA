import { apiRequest } from "@/lib/api-client";
import type { BillItem, PaginatedResponse, TariffItem } from "@/types/api";

export function listTariffs(): Promise<PaginatedResponse<TariffItem>> {
  return apiRequest<PaginatedResponse<TariffItem>>("/api/tariffs/");
}

export function createTariff(payload: {
  name: string;
  rate_per_kwh: string;
  fixed_charge: string;
  effective_start_date: string;
  is_active: boolean;
}): Promise<TariffItem> {
  return apiRequest<TariffItem>("/api/tariffs/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function listCustomerBills(
  customerId: number,
): Promise<PaginatedResponse<BillItem>> {
  return apiRequest<PaginatedResponse<BillItem>>(
    `/api/customers/${customerId}/bills/`,
  );
}

export function generateBill(payload: {
  customer_id: number;
  tariff_id: number;
  billing_period_start: string;
  billing_period_end: string;
}): Promise<{ created: boolean; bill: BillItem }> {
  return apiRequest("/api/billing/generate/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
