"use client";

import { useCallback, useEffect, useState } from "react";
import { BarChart3 } from "lucide-react";

import { AppShell } from "@/components/layout/AppShell";
import { DashboardCard } from "@/components/ui/DashboardCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatCard } from "@/components/ui/StatCard";
import { ApiError } from "@/lib/api-client";
import { fetchLoadForecasts, generateLoadForecasts } from "@/services/forecasts";
import { listFeeders } from "@/services/grid";
import type { Feeder, LoadForecastResponse } from "@/types/api";

export default function LoadForecastingPage() {
  const [scope, setScope] = useState<"grid" | "feeder">("grid");
  const [feederId, setFeederId] = useState("");
  const [feeders, setFeeders] = useState<Feeder[]>([]);
  const [data, setData] = useState<LoadForecastResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listFeeders()
      .then((res) => setFeeders(res.results))
      .catch(() => {});
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchLoadForecasts({
        target_scope: scope,
        feeder: scope === "feeder" && feederId ? feederId : undefined,
      });
      setData(res);
      setError(null);
    } catch (err) {
      if (!(err instanceof ApiError && err.status === 401)) {
        setError(err instanceof Error ? err.message : "Failed to load forecasts.");
      }
    } finally {
      setLoading(false);
    }
  }, [scope, feederId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleGenerate() {
    if (scope === "feeder" && !feederId) return;
    setGenerating(true);
    setError(null);
    try {
      await generateLoadForecasts({
        target_scope: scope,
        feeder_id: scope === "feeder" && feederId ? Number(feederId) : undefined,
        horizon_hours: 24,
      });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate forecast.");
    } finally {
      setGenerating(false);
    }
  }

  return (
    <AppShell
      title="Load Forecasting"
      greeting="Chronological 80/20 · Baseline vs RandomForestRegressor"
      headerActionLabel={generating ? "Generating..." : "Generate 24h"}
      onHeaderAction={handleGenerate}
    >
      <div className="p-4 space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}>
              Forecast Scope
            </label>
            <select
              value={scope}
              onChange={(e) => setScope(e.target.value as "grid" | "feeder")}
              className="h-8 px-2.5 text-[12px]"
            >
              <option value="grid">Grid-wide</option>
              <option value="feeder">Feeder-level</option>
            </select>
          </div>

          {scope === "feeder" ? (
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}>
                Feeder
              </label>
              <select
                value={feederId}
                onChange={(e) => setFeederId(e.target.value)}
                className="h-8 px-2.5 text-[12px]"
              >
                <option value="">Select feeder...</option>
                {feeders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.code} - {f.name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
        </div>

        {error ? (
          <div
            className="rounded-xl p-3 text-[12px]"
            style={{
              background: "rgba(249, 115, 22, 0.08)",
              border: "1px solid var(--warning)",
              color: "var(--warning)",
            }}
          >
            {error}
          </div>
        ) : null}

        {loading ? (
          <p className="text-[12px] font-mono" style={{ color: "var(--text-3)" }}>
            Loading forecast data...
          </p>
        ) : data ? (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            {data.evaluations.length > 0 ? (
              <div className="col-span-1 md:col-span-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {data.evaluations.slice(0, 2).map((ev) => (
                  <StatCard
                    key={ev.id}
                    label={ev.model_version}
                    value={`${ev.mae} kW`}
                    hint={`MAE | RMSE: ${ev.rmse} kW${ev.mape_percent ? ` | MAPE: ${ev.mape_percent}%` : ""} (n=${ev.test_size})`}
                  />
                ))}
              </div>
            ) : null}

            <DashboardCard
              title="Upcoming Load Predictions"
              subtitle="Hourly horizon (kW)"
              colSpan="md:col-span-12"
              noPadding
            >
              {data.forecasts.length === 0 ? (
                <div className="p-4">
                  <EmptyState
                    icon={<BarChart3 className="w-5 h-5" />}
                    title="No forecasts generated yet"
                    description="At least 48 contiguous hourly meter reading intervals are required to train and evaluate the forecasting models without fabricating predictions."
                  />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="orbit-table w-full text-left">
                    <thead>
                      <tr>
                        <th>Forecast Time</th>
                        <th>Predicted (kW)</th>
                        <th>Actual (kW)</th>
                        <th>Model Version</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.forecasts.slice(0, 24).map((f) => (
                        <tr key={f.id}>
                          <td className="font-mono">
                            {new Date(f.forecast_timestamp).toLocaleString()}
                          </td>
                          <td className="font-mono font-semibold" style={{ color: "var(--success)" }}>
                            {f.predicted_demand_kw}
                          </td>
                          <td className="font-mono">
                            {f.actual_demand_kw !== null && f.actual_demand_kw !== undefined
                              ? f.actual_demand_kw
                              : "—"}
                          </td>
                          <td className="font-mono text-[11px]" style={{ color: "var(--text-3)" }}>
                            {f.model_version}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </DashboardCard>
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}
