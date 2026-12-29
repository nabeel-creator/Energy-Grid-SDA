"use client";

import { useCallback, useEffect, useState } from "react";

import { AppShell } from "@/components/layout/AppShell";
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
    <AppShell title="Load Forecasting">
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="block text-xs text-slate-400">Forecast Scope</label>
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value as "grid" | "feeder")}
                className="mt-1 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white"
              >
                <option value="grid">Grid-wide</option>
                <option value="feeder">Feeder-level</option>
              </select>
            </div>

            {scope === "feeder" ? (
              <div>
                <label className="block text-xs text-slate-400">Feeder</label>
                <select
                  value={feederId}
                  onChange={(e) => setFeederId(e.target.value)}
                  className="mt-1 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white"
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

          <button
            type="button"
            disabled={generating || (scope === "feeder" && !feederId)}
            onClick={handleGenerate}
            className="rounded-md bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
          >
            {generating ? "Training & Generating..." : "Generate 24h Forecast"}
          </button>
        </div>

        {error ? (
          <div className="rounded-lg border border-amber-800 bg-amber-950/40 p-4 text-xs text-amber-200">
            {error}
          </div>
        ) : null}

        {loading ? (
          <p className="text-sm text-slate-400">Loading forecast data...</p>
        ) : data ? (
          <>
            {data.evaluations.length > 0 ? (
              <section>
                <h2 className="mb-3 text-sm font-semibold text-slate-200">
                  Model Evaluation (Chronological Holdout)
                </h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {data.evaluations.slice(0, 2).map((ev) => (
                    <StatCard
                      key={ev.id}
                      label={ev.model_version}
                      value={`MAE ${ev.mae} kW`}
                      hint={`RMSE: ${ev.rmse} kW${
                        ev.mape_percent ? ` | MAPE: ${ev.mape_percent}%` : ""
                      } (n=${ev.test_size})`}
                    />
                  ))}
                </div>
              </section>
            ) : null}

            <section className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
              <h2 className="mb-3 text-sm font-semibold text-slate-200">
                Upcoming Load Predictions
              </h2>
              {data.forecasts.length === 0 ? (
                <p className="text-xs text-slate-400">
                  No forecasts generated yet. At least 48 hourly meter reading intervals are
                  required to train and evaluate the forecasting models.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-800 text-slate-400">
                      <tr>
                        <th className="py-2 pr-4">Forecast Time</th>
                        <th className="py-2 pr-4">Predicted (kW)</th>
                        <th className="py-2 pr-4">Actual (kW)</th>
                        <th className="py-2 pr-4">Model Version</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {data.forecasts.slice(0, 24).map((f) => (
                        <tr key={f.id}>
                          <td className="py-2 pr-4 text-slate-300">
                            {new Date(f.forecast_timestamp).toLocaleString()}
                          </td>
                          <td className="py-2 pr-4 font-mono text-emerald-300">
                            {f.predicted_demand_kw}
                          </td>
                          <td className="py-2 pr-4 font-mono text-slate-300">
                            {f.actual_demand_kw !== null && f.actual_demand_kw !== undefined
                              ? f.actual_demand_kw
                              : "—"}
                          </td>
                          <td className="py-2 pr-4 font-mono text-slate-400">{f.model_version}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        ) : null}
      </div>
    </AppShell>
  );
}
