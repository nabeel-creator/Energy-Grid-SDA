"use client";

import { useCallback, useEffect, useState } from "react";
import { Wrench } from "lucide-react";

import { AppShell } from "@/components/layout/AppShell";
import { DashboardCard } from "@/components/ui/DashboardCard";
import { EmptyState } from "@/components/ui/EmptyState";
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
    <AppShell
      title="Restoration Planning"
      greeting="Greedy Baseline vs Google OR-Tools CP-SAT · Safety Gate"
      headerActionLabel={busy ? "Computing..." : "Generate Plans"}
      onHeaderAction={handleGenerate}
    >
      <div className="p-4 space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}>
              Filter / Target Outage
            </label>
            <select
              value={selectedOutageId}
              onChange={(e) => setSelectedOutageId(e.target.value)}
              className="h-8 px-2.5 text-[12px]"
            >
              <option value="">All outages</option>
              {outages.map((o) => (
                <option key={o.id} value={o.id}>
                  #{o.id} — {o.target_label} ({o.affected_customers_count} affected)
                </option>
              ))}
            </select>
          </div>
        </div>

        {error ? (
          <div
            className="rounded-xl p-3 text-[12px]"
            style={{
              background: "rgba(239, 68, 68, 0.08)",
              border: "1px solid var(--danger)",
              color: "var(--danger)",
            }}
          >
            {error}
          </div>
        ) : null}

        {loading ? (
          <p className="text-[12px] font-mono" style={{ color: "var(--text-3)" }}>
            Loading restoration plans...
          </p>
        ) : plans.length === 0 ? (
          <EmptyState
            icon={<Wrench className="w-5 h-5" />}
            title="No restoration plans yet"
            description="Select an outage above and click Generate Plans to compare Greedy and OR-Tools CP-SAT restoration."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            {plans.map((p) => (
              <DashboardCard
                key={p.id}
                title={`Plan #${p.id} · ${p.algorithm.toUpperCase()}`}
                subtitle={`Outage #${p.outage}`}
                colSpan="md:col-span-6"
                headerRight={<StatusBadge status={p.status} />}
              >
                <div className="space-y-3">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {[
                      { label: "Restored Cust.", value: p.restored_customers_count },
                      { label: "Restored Load", value: `${p.restored_demand_kw} kW`, accent: "var(--success)" },
                      { label: "Switches", value: p.switching_operations_count },
                      { label: "Utilization", value: `${p.capacity_utilization_pct}%` },
                      {
                        label: "Violations",
                        value: p.capacity_violations,
                        accent: p.capacity_violations === 0 ? "var(--success)" : "var(--danger)",
                      },
                      { label: "Compute Time", value: `${p.computation_time_ms} ms` },
                    ].map((m) => (
                      <div
                        key={m.label}
                        className="rounded-lg p-2"
                        style={{
                          background: "var(--bg-2)",
                          border: "1px solid var(--border)",
                        }}
                      >
                        <p
                          className="text-[10px] uppercase tracking-wider"
                          style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}
                        >
                          {m.label}
                        </p>
                        <p
                          className="mt-0.5 font-mono text-[13px] font-semibold tabular-nums"
                          style={{ color: m.accent ?? "var(--text)" }}
                        >
                          {m.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  {p.switching_orders.length > 0 ? (
                    <div
                      className="rounded-lg p-2.5"
                      style={{
                        background: "var(--bg-2)",
                        border: "1px solid var(--border)",
                      }}
                    >
                      <p
                        className="text-[10px] font-semibold uppercase tracking-wider mb-1"
                        style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}
                      >
                        Switching Orders
                      </p>
                      <ul className="space-y-1 font-mono text-[11px]" style={{ color: "var(--text-2)" }}>
                        {p.switching_orders.map((so) => (
                          <li key={so.id}>
                            {so.sequence_number}. {so.action.toUpperCase()} {so.switch_code}
                            {so.executed ? (
                              <span style={{ color: "var(--success)" }}> · executed</span>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  <div className="flex flex-wrap gap-2 pt-1">
                    {p.status === "draft" ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleApprove(p.id)}
                        className="h-8 rounded-lg px-3.5 text-xs font-bold transition-opacity hover:opacity-85 disabled:opacity-40"
                        style={{
                          background: "var(--bg-3)",
                          border: "1px solid var(--border-2)",
                          color: "var(--text)",
                          fontFamily: "var(--font-syne)",
                        }}
                      >
                        Approve Plan
                      </button>
                    ) : null}
                    {p.status === "approved" ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleExecute(p.id)}
                        className="h-8 rounded-lg px-3.5 text-xs font-bold transition-opacity hover:opacity-85 disabled:opacity-40"
                        style={{
                          background: "var(--text)",
                          color: "var(--bg)",
                          fontFamily: "var(--font-syne)",
                        }}
                      >
                        Validate &amp; Execute (Simulated)
                      </button>
                    ) : null}
                  </div>
                </div>
              </DashboardCard>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
