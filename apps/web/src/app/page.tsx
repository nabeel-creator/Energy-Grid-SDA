"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle,
  Cpu,
  Gauge,
  RefreshCw,
  Server,
  Users,
} from "lucide-react";

import { AppShell } from "@/components/layout/AppShell";
import { ALL_NAV_ITEMS } from "@/components/layout/nav-config";
import { DashboardCard } from "@/components/ui/DashboardCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatCard } from "@/components/ui/StatCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TodayGlance, type GlancePillItem } from "@/components/ui/TodayGlance";
import { ApiError } from "@/lib/api-client";
import { fetchDashboardSummary, fetchSystemStatus } from "@/services/system";
import type { DashboardSummary, SystemStatusResponse } from "@/types/api";

export default function OverviewPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [sysStatus, setSysStatus] = useState<SystemStatusResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const [summaryData, statusData] = await Promise.all([
        fetchDashboardSummary(),
        fetchSystemStatus(),
      ]);
      setSummary(summaryData);
      setSysStatus(statusData);
      setError(null);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        return;
      }
      setError(err instanceof Error ? err.message : "Failed to load dashboard.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const timer = setInterval(() => loadData(false), 15000);
    return () => clearInterval(timer);
  }, [loadData]);

  const healthyCount = sysStatus
    ? Object.values(sysStatus.dependencies).filter((d) => d.status === "healthy").length
    : 0;
  const totalDeps = sysStatus ? Object.keys(sysStatus.dependencies).length : 4;

  const pills: GlancePillItem[] = summary
    ? [
        {
          icon: <Server size={12} />,
          label: "substations",
          value: summary.counts.substations,
        },
        {
          icon: <Gauge size={12} />,
          label: "active meters",
          value: summary.counts.active_meters,
          accent: summary.counts.active_meters > 0 ? "success" : undefined,
        },
        {
          icon: <Activity size={12} />,
          label: "readings",
          value: summary.counts.total_readings,
        },
        {
          icon: healthyCount === totalDeps ? <CheckCircle size={12} /> : <AlertTriangle size={12} />,
          label: "dependencies",
          value: `${healthyCount}/${totalDeps}`,
          accent:
            healthyCount === totalDeps
              ? "success"
              : healthyCount === 0
                ? "danger"
                : "warning",
        },
      ]
    : [];

  return (
    <AppShell
      title="Overview"
      greeting="Operations Console · Auto-refresh 15s"
      headerActionLabel={refreshing ? "Refreshing..." : "Refresh"}
      onHeaderAction={() => loadData(true)}
    >
      {summary ? <TodayGlance label="Today" pills={pills} /> : null}

      <div className="p-4">
        {loading ? (
          <p className="text-[12px] font-mono" style={{ color: "var(--text-3)" }}>
            Loading operational overview...
          </p>
        ) : error ? (
          <div
            className="rounded-xl p-4 text-[12px]"
            style={{
              background: "rgba(239, 68, 68, 0.08)",
              border: "1px solid var(--danger)",
              color: "var(--danger)",
            }}
          >
            {error}
          </div>
        ) : summary ? (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            {/* Compact KPI Strip */}
            <div className="col-span-1 md:col-span-12 grid grid-cols-2 lg:grid-cols-6 gap-3">
              <StatCard label="Substations" value={summary.counts.substations} icon={<Server size={13} />} />
              <StatCard label="Feeders" value={summary.counts.feeders} icon={<Cpu size={13} />} />
              <StatCard label="Transformers" value={summary.counts.transformers} icon={<Activity size={13} />} />
              <StatCard label="Customers" value={summary.counts.customers} icon={<Users size={13} />} />
              <StatCard
                label="Active Meters"
                value={summary.counts.active_meters}
                hint={`of ${summary.counts.total_meters} registered`}
                accent="success"
                icon={<Gauge size={13} />}
              />
              <StatCard
                label="Readings"
                value={summary.counts.total_readings}
                hint={`mode: ${summary.simulation_mode}`}
                icon={<RefreshCw size={13} />}
              />
            </div>

            {/* Primary Widget: Recent Meter Readings */}
            <DashboardCard
              title="Recent Meter Readings"
              subtitle="Latest 10 ingested events"
              colSpan="md:col-span-8"
              height="min-h-[320px]"
              expandHref="/readings"
              noPadding
            >
              {summary.recent_readings.length === 0 ? (
                <div className="p-4 h-full">
                  <EmptyState
                    icon={<Activity className="w-5 h-5" />}
                    title="No meter readings yet"
                    description="Publish synthetic readings via simulate_meter_readings and run the Redpanda consumer to stream telemetry here."
                  />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="orbit-table w-full text-left">
                    <thead>
                      <tr>
                        <th>Meter</th>
                        <th>Timestamp</th>
                        <th>Energy (kWh)</th>
                        <th>Voltage (V)</th>
                        <th>Current (A)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.recent_readings.map((r) => (
                        <tr key={r.id}>
                          <td className="font-mono font-medium" style={{ color: "var(--text)" }}>
                            {r.meter_serial}
                          </td>
                          <td className="font-mono">
                            {new Date(r.reading_timestamp).toLocaleString()}
                          </td>
                          <td className="font-mono font-semibold" style={{ color: "var(--success)" }}>
                            {r.energy_kwh}
                          </td>
                          <td className="font-mono">{r.voltage_v ?? "—"}</td>
                          <td className="font-mono">{r.current_a ?? "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </DashboardCard>

            {/* Right Widget: System Health */}
            <DashboardCard
              title="System Dependencies"
              subtitle={`${healthyCount}/${totalDeps} healthy`}
              colSpan="md:col-span-4"
              height="min-h-[320px]"
              expandHref="/status"
            >
              {sysStatus ? (
                <div className="space-y-2.5">
                  {Object.entries(sysStatus.dependencies).map(([name, dep]) => (
                    <div
                      key={name}
                      className="rounded-lg p-2.5"
                      style={{
                        background: "var(--bg-2)",
                        border: "1px solid var(--border)",
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="text-[11px] font-semibold uppercase tracking-wider"
                          style={{ color: "var(--text)", fontFamily: "var(--font-syne)" }}
                        >
                          {name.replaceAll("_", " ")}
                        </span>
                        <StatusBadge status={dep.status} />
                      </div>
                      <p className="mt-1 text-[11px]" style={{ color: "var(--text-3)" }}>
                        {dep.detail}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[12px]" style={{ color: "var(--text-3)" }}>
                  Dependency probe unavailable.
                </p>
              )}
            </DashboardCard>

            {/* Bottom Widget: Quick Navigation Grid */}
            <DashboardCard
              title="Platform Modules"
              subtitle="Direct access across all operational domains"
              colSpan="md:col-span-12"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {ALL_NAV_ITEMS.filter((item) => item.href !== "/").map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="group flex items-start justify-between gap-2 rounded-lg p-3 transition-colors hover:bg-[var(--bg-3)]"
                      style={{
                        background: "var(--bg-2)",
                        border: "1px solid var(--border)",
                      }}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Icon className="w-3.5 h-3.5 shrink-0" style={{ color: "var(--text-2)" }} />
                          <span
                            className="text-[12px] font-semibold truncate"
                            style={{ color: "var(--text)", fontFamily: "var(--font-syne)" }}
                          >
                            {item.label}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] truncate" style={{ color: "var(--text-3)" }}>
                          {item.description}
                        </p>
                      </div>
                      <ArrowUpRight
                        className="w-3.5 h-3.5 shrink-0 opacity-40 transition-opacity group-hover:opacity-100"
                        style={{ color: "var(--text)" }}
                      />
                    </Link>
                  );
                })}
              </div>
            </DashboardCard>
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}
