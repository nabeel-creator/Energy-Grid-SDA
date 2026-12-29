export interface ApiHealthResponse {
  status: string;
  service: string;
  simulation_mode: string;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface TokenPair {
  access: string;
  refresh: string;
}

export interface UserProfile {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  is_superuser: boolean;
  roles: string[];
}

export type AssetStatus = "active" | "inactive" | "maintenance";
export type CustomerCategory = "residential" | "commercial" | "industrial";

export interface Substation {
  id: number;
  code: string;
  name: string;
  region: string;
  capacity_mw: string;
  status: AssetStatus;
  created_at: string;
  updated_at: string;
}

export interface Feeder {
  id: number;
  code: string;
  name: string;
  substation: number;
  substation_code: string;
  capacity_mw: string;
  status: AssetStatus;
  created_at: string;
  updated_at: string;
}

export interface Transformer {
  id: number;
  code: string;
  name: string;
  feeder: number;
  feeder_code: string;
  rated_capacity_kva: string;
  status: AssetStatus;
  created_at: string;
  updated_at: string;
}

export interface Customer {
  id: number;
  customer_number: string;
  display_name: string;
  transformer: number;
  transformer_code: string;
  customer_category: CustomerCategory;
  status: AssetStatus;
  created_at: string;
  updated_at: string;
}

export interface Meter {
  id: number;
  serial_number: string;
  customer: number;
  customer_number: string;
  customer_name: string;
  status: AssetStatus;
  installed_at: string;
  created_at: string;
  updated_at: string;
}

export interface MeterReading {
  id: number;
  meter: number;
  meter_serial: string;
  event_id: string;
  reading_timestamp: string;
  energy_kwh: string;
  voltage_v: string | null;
  current_a: string | null;
  created_at: string;
}

export interface TopologyNode {
  id: string;
  type: "substation" | "feeder" | "transformer" | "customer";
  label: string;
  code?: string;
  status?: AssetStatus;
}

export interface TopologyEdge {
  source: string;
  target: string;
}

export interface GridTopology {
  nodes: TopologyNode[];
  edges: TopologyEdge[];
}

export interface DashboardSummary {
  simulation_mode: string;
  counts: {
    substations: number;
    feeders: number;
    transformers: number;
    customers: number;
    total_meters: number;
    active_meters: number;
    total_readings: number;
  };
  recent_readings: MeterReading[];
}

export interface DependencyHealth {
  status: "healthy" | "degraded" | "unhealthy" | "unknown";
  detail: string;
}

export interface SystemStatusResponse {
  simulation_mode: string;
  dependencies: {
    api: DependencyHealth;
    database: DependencyHealth;
    redpanda: DependencyHealth;
    meter_consumer: DependencyHealth;
  };
}

export interface LoadForecastItem {
  id: number;
  target_scope: "grid" | "feeder";
  feeder: number | null;
  feeder_code: string | null;
  forecast_timestamp: string;
  predicted_demand_kw: string;
  actual_demand_kw?: number | null;
  model_version: string;
  generated_at: string;
}

export interface ForecastEvaluationItem {
  id: number;
  target_scope: "grid" | "feeder";
  feeder: number | null;
  feeder_code: string | null;
  model_version: string;
  train_size: number;
  test_size: number;
  mae: string;
  rmse: string;
  mape_percent: string | null;
  evaluated_at: string;
}

export interface LoadForecastResponse {
  target_scope: string;
  feeder_id: number | null;
  evaluations: ForecastEvaluationItem[];
  forecasts: LoadForecastItem[];
  historical_demand: { timestamp: string; actual_demand_kw: number }[];
}

export interface OutageItem {
  id: number;
  fault_type: string;
  severity: string;
  status: string;
  substation: number | null;
  feeder: number | null;
  transformer: number | null;
  connection: number | null;
  target_label: string;
  detected_at: string;
  description: string;
  affected_customers_count: number;
  affected_region: string;
}

export interface AffectedCustomerItem {
  customer_id: number;
  customer_number: string;
  display_name: string;
  customer_category: CustomerCategory;
  transformer_code: string;
}

export interface RestorationPlanStepItem {
  id: number;
  step_order: number;
  transformer: number;
  transformer_code: string;
  connection: number;
  connection_code: string;
  estimated_demand_kw: string;
  customers_count: number;
  priority_score: number;
}

export interface SwitchingOrderItem {
  id: number;
  switch: number;
  switch_code: string;
  action: string;
  sequence_number: number;
  safety_approved: boolean;
  safety_reason: string;
  executed: boolean;
  executed_at: string | null;
}

export interface RestorationPlanItem {
  id: number;
  outage: number;
  algorithm: "greedy" | "ortools";
  status: string;
  restored_customers_count: number;
  restored_demand_kw: string;
  switching_operations_count: number;
  capacity_utilization_pct: string;
  capacity_violations: number;
  computation_time_ms: string;
  approved_at: string | null;
  executed_at: string | null;
  created_at: string;
  steps: RestorationPlanStepItem[];
  switching_orders: SwitchingOrderItem[];
}

export interface DERUnitItem {
  id: number;
  name: string;
  unit_type: "solar" | "battery";
  feeder: number | null;
  transformer: number | null;
  connected_asset_label: string;
  rated_power_kw: string;
  battery_capacity_kwh: string | null;
  state_of_charge_kwh: string;
  max_charge_kw: string | null;
  max_discharge_kw: string | null;
  status: AssetStatus;
}

export interface DERDispatchItem {
  id: number;
  der_unit: number;
  der_unit_name: string;
  dispatch_type: "solar_generation" | "charge" | "discharge";
  requested_power_kw: string;
  duration_hours: string;
  simulated_energy_kwh: string;
  simulated_weather: string;
  status: string;
  safety_reason: string;
  timestamp: string;
}

export interface DemandResponseParticipationItem {
  id: number;
  customer: number;
  customer_number: string;
  display_name: string;
  customer_category: CustomerCategory;
  eligible_flexible_load_kw: string;
  requested_reduction_kw: string;
  achieved_reduction_kw: string;
  status: string;
}

export interface DemandResponseEventItem {
  id: number;
  title: string;
  start_time: string;
  end_time: string;
  target_reduction_kw: string;
  status: string;
  baseline_demand_kw: string;
  expected_reduction_kw: string;
  actual_reduction_kw: string;
  fairness_spread_pct: string;
  created_at: string;
  participations: DemandResponseParticipationItem[];
}

export interface TariffItem {
  id: number;
  name: string;
  rate_per_kwh: string;
  fixed_charge: string;
  effective_start_date: string;
  effective_end_date: string | null;
  is_active: boolean;
}

export interface BillItem {
  id: number;
  customer: number;
  customer_number: string;
  tariff: number;
  tariff_name: string;
  billing_period_start: string;
  billing_period_end: string;
  total_consumption_kwh: string;
  energy_charge: string;
  fixed_charge: string;
  total_amount: string;
  revision_number: number;
  status: string;
  generated_at: string;
}
