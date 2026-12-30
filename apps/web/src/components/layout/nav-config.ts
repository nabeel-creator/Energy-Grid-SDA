import type { ComponentType, SVGProps } from "react";
import {
  Activity,
  BarChart3,
  Bolt,
  Cpu,
  Gauge,
  GitBranch,
  LayoutGrid,
  Receipt,
  Server,
  ShieldAlert,
  SlidersHorizontal,
  Sun,
  Wrench,
} from "lucide-react";

export interface NavItem {
  label: string;
  shortLabel: string;
  href: string;
  keyword: string;
  description: string;
  icon: ComponentType<SVGProps<SVGSVGElement> & { size?: number; strokeWidth?: number }>;
}

/** 6 primary items shown directly on the slim desktop icon rail. */
export const PRIMARY_NAV_ITEMS: NavItem[] = [
  {
    label: "Overview",
    shortLabel: "Home",
    href: "/",
    keyword: "home overview dashboard",
    description: "Operational summary & live telemetry",
    icon: LayoutGrid,
  },
  {
    label: "Grid Assets",
    shortLabel: "Assets",
    href: "/assets",
    keyword: "assets substations feeders transformers customers",
    description: "Substations, feeders, transformers & customers",
    icon: Server,
  },
  {
    label: "Grid Topology",
    shortLabel: "Topo",
    href: "/topology",
    keyword: "topology graph network hierarchy",
    description: "NetworkX distribution hierarchy",
    icon: GitBranch,
  },
  {
    label: "Outages",
    shortLabel: "Outage",
    href: "/outages",
    keyword: "outages faults bfs affected",
    description: "Fault detection & customer correlation",
    icon: ShieldAlert,
  },
  {
    label: "Restoration",
    shortLabel: "Restore",
    href: "/restoration",
    keyword: "restoration ortools greedy switch safety",
    description: "Capacity-constrained restoration plans",
    icon: Wrench,
  },
  {
    label: "Load Forecasting",
    shortLabel: "Forecast",
    href: "/forecasting",
    keyword: "forecast load ai ml random forest",
    description: "Short-term demand prediction & metrics",
    icon: BarChart3,
  },
];

/** Overflow items displayed in the "More" hover flyout and mobile drawer. */
export const MORE_NAV_ITEMS: NavItem[] = [
  {
    label: "Smart Meters",
    shortLabel: "Meters",
    href: "/meters",
    keyword: "meters registry serial",
    description: "Smart meter registry & status",
    icon: Gauge,
  },
  {
    label: "Meter Readings",
    shortLabel: "Readings",
    href: "/readings",
    keyword: "readings telemetry kwh redpanda",
    description: "Time-series consumption logs",
    icon: Activity,
  },
  {
    label: "DER Management",
    shortLabel: "DER",
    href: "/der",
    keyword: "der solar battery storage dispatch",
    description: "Simulated solar PV & battery storage",
    icon: Sun,
  },
  {
    label: "Demand Response",
    shortLabel: "DR",
    href: "/demand-response",
    keyword: "demand response dr peak fairness",
    description: "Flexible load allocation & fairness",
    icon: SlidersHorizontal,
  },
  {
    label: "Tariff & Billing",
    shortLabel: "Billing",
    href: "/billing",
    keyword: "billing tariff invoice revision",
    description: "Dynamic tariffs & revisioned bills",
    icon: Receipt,
  },
  {
    label: "System Status",
    shortLabel: "Status",
    href: "/status",
    keyword: "status health database redpanda consumer",
    description: "Live dependency health checks",
    icon: Cpu,
  },
];

export const ALL_NAV_ITEMS: NavItem[] = [...PRIMARY_NAV_ITEMS, ...MORE_NAV_ITEMS];

/** Mobile 5-column bottom tab items (4 links + "More" trigger). */
export const MOBILE_TABS: NavItem[] = [
  PRIMARY_NAV_ITEMS[0], // Home
  PRIMARY_NAV_ITEMS[1], // Assets
  PRIMARY_NAV_ITEMS[3], // Outages
  PRIMARY_NAV_ITEMS[5], // Forecast
];

export const BrandIcon = Bolt;
