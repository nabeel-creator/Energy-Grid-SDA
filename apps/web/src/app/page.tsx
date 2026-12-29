"use client";

import { useCallback, useEffect, useState } from "react";

import { AppShell } from "@/components/layout/AppShell";
import { StatCard } from "@/components/ui/StatCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ApiError } from "@/lib/api-client";
import { fetchDashboardSummary, fetchSystemStatus } from "@/services/system";
import type { DashboardSummary, SystemStatusResponse } from "@/types/api";

export default function OverviewPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [sysStatus, setSysStatus] = useState<SystemStatusResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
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
    }
  }, []);

  useEffect(() => {
    loadData();
    const timer = setInterval(loadData, 15000);
    return () => clearInterval(timer);
  }, [loadData]);

  return (
    <AppShell title="Overview Dashboard">
      {loading ? (
        <p className="text-sm text-slate-400">Loading operational overview...</p>
      ) : error ? (
        <div className="rounded-lg border border-rose-800 bg-rose-950/40 p-4 text-sm text-rose-300">
          {error}
        </div>
      ) : summary ? (
        <div className="space-y-8">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-400">
              Auto-refreshes every 15 seconds. Mode:{" "}
              <span className="font-semibold text-emerald-400">
                {summary.simulation_mode}
              </span>
            </p>
            <button
              type="button"
              onClick={loadData}
              className="rounded border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
            >
              Refresh Now
            </button>
          </div>

          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <StatCard label="Substations" value={summary.counts.substations} />
            <StatCard label="Feeders" value={summary.counts.feeders} />
            <StatCard label="Transformers" value={summary.counts.transformers} />
            <StatCard label="Customers" value={summary.counts.customers} />
            <StatCard
              label="Active Smart Meters"
              value={summary.counts.active_meters}
              hint={`Total registered: ${summary.counts.total_meters}`}
            />
            <StatCard
              label="Total Readings Received"
              value={summary.counts.total_readings}
            />
          </section>

          {sysStatus ? (
            <section className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
              <h2 className="mb-3 text-sm font-semibold text-slate-200">
                System Health Summary
              </h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {Object.entries(sysStatus.dependencies).map(([name, dep]) => (
                  <div
                    key={name}
                    className="flex items-center justify-between rounded border border-slate-800 bg-slate-950/60 px-3 py-2"
                  >
                    <span className="text-xs font-medium uppercase text-slate-300">
                      {name.replace("_", " ")}
                    </span>
                    <StatusBadge status={dep.status} />
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          <section className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
            <h2 className="mb-3 text-sm font-semibold text-slate-200">
              Recent Meter Readings
            </h2>
            {summary.recent_readings.length === 0 ? (
              <p className="text-sm text-slate-400">
                No meter readings stored yet. Run the simulator and consumer to ingest readings.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-800 text-slate-400">
                    <tr>
                      <th className="py-2 pr-4">Meter</th>
                      <th className="py-2 pr-4">Reading Time</th>
                      <th className="py-2 pr-4">Energy (kWh)</th>
                      <th className="py-2 pr-4">Voltage (V)</th>
                      <th className="py-2 pr-4">Current (A)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {summary.recent_readings.map((r) => (
                      <tr key={r.id}>
                        <td className="py-2 pr-4 font-mono text-slate-200">
                          {r.meter_serial}
                        </td>
                        <td className="py-2 pr-4 text-slate-300">
                          {new Date(r.reading_timestamp).toLocaleString()}
                        </td>
                        <td className="py-2 pr-4 font-mono text-emerald-300">
                          {r.energy_kwh}
                        </td>
                        <td className="py-2 pr-4 font-mono text-slate-300">
                          {r.voltage_v ?? "—"}
                        </td>
                        <td className="py-2 pr-4 font-mono text-slate-300">
                          {r.current_a ?? "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      ) : null}
    </AppShell>
  );
}
