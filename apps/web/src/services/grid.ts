import { apiRequest } from "@/lib/api-client";
import type {
  Customer,
  Feeder,
  GridTopology,
  PaginatedResponse,
  Substation,
  Transformer,
} from "@/types/api";

function buildQuery(params: Record<string, string | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v) sp.set(k, v);
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

export function listSubstations(params: { search?: string; status?: string } = {}) {
  return apiRequest<PaginatedResponse<Substation>>(
    `/api/grid/substations/${buildQuery(params)}`,
  );
}

export function createSubstation(payload: {
  code: string;
  name: string;
  region: string;
  capacity_mw: string;
  status: string;
}) {
  return apiRequest<Substation>("/api/grid/substations/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateSubstation(id: number, payload: Partial<Substation>) {
  return apiRequest<Substation>(`/api/grid/substations/${id}/`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function listFeeders(params: { search?: string; status?: string } = {}) {
  return apiRequest<PaginatedResponse<Feeder>>(
    `/api/grid/feeders/${buildQuery(params)}`,
  );
}

export function createFeeder(payload: {
  code: string;
  name: string;
  substation: number;
  capacity_mw: string;
  status: string;
}) {
  return apiRequest<Feeder>("/api/grid/feeders/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateFeeder(id: number, payload: Partial<Feeder>) {
  return apiRequest<Feeder>(`/api/grid/feeders/${id}/`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function listTransformers(params: { search?: string; status?: string } = {}) {
  return apiRequest<PaginatedResponse<Transformer>>(
    `/api/grid/transformers/${buildQuery(params)}`,
  );
}

export function createTransformer(payload: {
  code: string;
  name: string;
  feeder: number;
  rated_capacity_kva: string;
  status: string;
}) {
  return apiRequest<Transformer>("/api/grid/transformers/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateTransformer(id: number, payload: Partial<Transformer>) {
  return apiRequest<Transformer>(`/api/grid/transformers/${id}/`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function listCustomers(params: { search?: string; status?: string } = {}) {
  return apiRequest<PaginatedResponse<Customer>>(
    `/api/grid/customers/${buildQuery(params)}`,
  );
}

export function createCustomer(payload: {
  customer_number: string;
  display_name: string;
  transformer: number;
  customer_category: string;
  status: string;
}) {
  return apiRequest<Customer>("/api/grid/customers/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateCustomer(id: number, payload: Partial<Customer>) {
  return apiRequest<Customer>(`/api/grid/customers/${id}/`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function fetchGridTopology() {
  return apiRequest<GridTopology>("/api/grid/topology/");
}
