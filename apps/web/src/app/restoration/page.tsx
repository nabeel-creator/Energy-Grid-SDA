"use client";

import { useCallback, useEffect, useState } from "react";

import { AppShell } from "@/components/layout/AppShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { listOutages } from "@/services/outages";
import {
  approveRestorationPlan,
  executeRestorationPlan,
  generateRestorationPlan,
  listRestorationPlans,
} from "@/services/restoration";
import type { OutageItem, RestorationPlanItem } from "@/types/api";

export default function RestorationPlanningPage() {
  const [outages, setOutages] = useState<OutageItem[]>([]);
  const [selectedOutageId, setSelectedOutageId] = useState("");
  const [plans, setPlans] = useState<RestorationPlanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [outRes, planRes] = await Promise.all([
        listOutages(),
        listRestorationPlans(selectedOutageId ? Number(selectedOutageId) : undefined),
      ]);
      setOutages(outRes.results);
      setPlans(planRes.results);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load restoration plans.");
    } finally {
      setLoading(false);
    }
  }, [selectedOutageId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleGenerate() {
    if (!selectedOutageId) return;
    setBusy(true);
    setError(null);
    try {
      await generateRestorationPlan(Number(selectedOutageId), "both");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate restoration plan.");
    } finally {
      setBusy(false);
    }
  }

  async function handleApprove(planId: number) {
    setBusy(true);
    setError(null);
    try {
      await approveRestorationPlan(planId);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to approve plan.");
    } finally {
      setBusy(false);
    }
  }

  async function handleExecute(planId: number) {
    setBusy(true);
    setError(null);
    try {
      await executeRestorationPlan(planId);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Safety validation or execution failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell title="Restoration Planning">
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 rounded-lg border border-slate-800 bg-slate-900/60 p-4">
          <div>
            <label className="block text-xs text-slate-400">Filter / Target Outage</label>
            <select
              value={selectedOutageId}
              onChange={(e) => setSelectedOutageId(e.target.value)}
              className="mt-1 rounded border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
            >
              <option value="">All outages</option>
              {outages.map((o) => (
                <option key={o.id} value={o.id}>
                  #{o.id} — {o.target_label} ({o.affected_customers_count} affected)
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            disabled={busy || !selectedOutageId}
            onClick={handleGenerate}
            className="rounded bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
          >
            {busy ? "Computing..." : "Generate Greedy + OR-Tools Plans"}
          </button>
        </div>

        {error ? (
          <div className="rounded-lg border border-rose-800 bg-rose-950/40 p-3 text-xs text-rose-300">
            {error}
          </div>
        ) : null}

        {loading ? (
          <p className="text-sm text-slate-400">Loading restoration plans...</p>
        ) : plans.length === 0 ? (
          <p className="text-sm text-slate-400">
            No restoration plans generated yet. Select an outage and generate plans.
          </p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {plans.map((p) => (
              <div
                key={p.id}
                className="rounded-lg border border-slate-800 bg-slate-900/60 p-4 space-y-3"
              >
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div>
                    <span className="text-xs font-semibold uppercase text-emerald-400">
                      {p.algorithm}
                    </span>
                    <h2 className="text-sm font-bold text-white">
                      Plan #{p.id} (Outage #{p.outage})
                    </h2>
                  </div>
                  <StatusBadge status={p.status} />
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
                  <div>
                    <p className="text-slate-400">Restored Customers</p>
                    <p className="font-mono font-semibold text-white">
                      {p.restored_customers_count}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Restored Demand</p>
                    <p className="font-mono font-semibold text-emerald-300">
                      {p.restored_demand_kw} kW
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Switches</p>
                    <p className="font-mono text-white">{p.switching_operations_count}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Capacity Util.</p>
                    <p className="font-mono text-white">{p.capacity_utilization_pct}%</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Violations</p>
                    <p className="font-mono text-white">{p.capacity_violations}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Compute Time</p>
                    <p className="font-mono text-slate-300">{p.computation_time_ms} ms</p>
                  </div>
                </div>

                {p.switching_orders.length > 0 ? (
                  <div className="border-t border-slate-800 pt-2 text-xs">
                    <p className="mb-1 font-medium text-slate-300">Switching Orders:</p>
                    <ul className="space-y-1 text-slate-400">
                      {p.switching_orders.map((so) => (
                        <li key={so.id} className="font-mono">
                          {so.sequence_number}. {so.action.toUpperCase()} {so.switch_code}
                          {so.executed ? " ✓ executed" : ""}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                <div className="flex gap-2 pt-2">
                  {p.status === "draft" ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleApprove(p.id)}
                      className="rounded bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
                    >
                      Approve Plan
                    </button>
                  ) : null}
                  {p.status === "approved" ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleExecute(p.id)}
                      className="rounded bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                    >
                      Validate &amp; Execute (Simulated)
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
