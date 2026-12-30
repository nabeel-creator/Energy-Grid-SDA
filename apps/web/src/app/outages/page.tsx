"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ShieldAlert } from "lucide-react";

import { AppShell } from "@/components/layout/AppShell";
import { DashboardCard } from "@/components/ui/DashboardCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { listFeeders } from "@/services/grid";
import {
  createOutage,
  fetchOutageAffectedCustomers,
  listOutages,
} from "@/services/outages";
import type { AffectedCustomerItem, Feeder, OutageItem } from "@/types/api";

export default function OutagesPage() {
  const [outages, setOutages] = useState<OutageItem[]>([]);
  const [feeders, setFeeders] = useState<Feeder[]>([]);
  const [selectedFeederId, setSelectedFeederId] = useState("");
  const [severity, setSeverity] = useState("high");
  const [description, setDescription] = useState("");
  const [selectedOutageId, setSelectedOutageId] = useState<number | null>(null);
  const [affectedCustomers, setAffectedCustomers] = useState<AffectedCustomerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [outRes, fdrRes] = await Promise.all([listOutages(), listFeeders()]);
      setOutages(outRes.results);
      setFeeders(fdrRes.results);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load outages.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleSimulateFault(e: FormEvent) {
    e.preventDefault();
    if (!selectedFeederId) return;
    setError(null);
    try {
      await createOutage({
        feeder: Number(selectedFeederId),
        severity,
        description: description || "Simulated feeder fault",
      });
      setDescription("");
      setSelectedFeederId("");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to report fault.");
    }
  }

  async function handleInspectAffected(outageId: number) {
    if (selectedOutageId === outageId) {
      setSelectedOutageId(null);
      return;
    }
    try {
      const res = await fetchOutageAffectedCustomers(outageId);
      setAffectedCustomers(res.customers);
      setSelectedOutageId(outageId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load affected customers.");
    }
  }

  return (
    <AppShell
      title="Outage Management"
      greeting="Fault Simulation · NetworkX BFS Correlation"
    >
      <div className="p-4 grid grid-cols-1 md:grid-cols-12 gap-4">
        <DashboardCard title="Inject Simulated Feeder Fault" colSpan="md:col-span-12">
          <form onSubmit={handleSimulateFault} className="flex flex-wrap items-end gap-3">
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}>
                Active Feeder
              </label>
              <select
                required
                value={selectedFeederId}
                onChange={(e) => setSelectedFeederId(e.target.value)}
                className="h-8 px-2.5 text-[12px]"
              >
                <option value="">Select active feeder...</option>
                {feeders
                  .filter((f) => f.status === "active")
                  .map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.code} - {f.name}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}>
                Severity
              </label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value)}
                className="h-8 px-2.5 text-[12px]"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>

            <div className="flex-1 min-w-[200px]">
              <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}>
                Description
              </label>
              <input
                type="text"
                placeholder="Optional fault description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="h-8 w-full px-3 text-[12px]"
              />
            </div>

            <button
              type="submit"
              disabled={!selectedFeederId}
              className="h-8 rounded-lg px-4 text-xs font-bold transition-opacity hover:opacity-85 disabled:opacity-40"
              style={{
                background: "var(--danger)",
                color: "#ffffff",
                fontFamily: "var(--font-syne)",
              }}
            >
              Simulate Fault
            </button>
          </form>
        </DashboardCard>

        {error ? (
          <div
            className="col-span-1 md:col-span-12 rounded-xl p-3 text-[12px]"
            style={{
              background: "rgba(239, 68, 68, 0.08)",
              border: "1px solid var(--danger)",
              color: "var(--danger)",
            }}
          >
            {error}
          </div>
        ) : null}

        <DashboardCard
          title="Recorded Outages"
          subtitle={`${outages.length} event(s)`}
          colSpan="md:col-span-12"
          noPadding
        >
          {loading ? (
            <p className="p-4 text-[12px] font-mono" style={{ color: "var(--text-3)" }}>
              Loading outages...
            </p>
          ) : outages.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon={<ShieldAlert className="w-5 h-5" />}
                title="No outages recorded"
                description="All active feeders are energized. Use the form above to simulate a synthetic feeder fault."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="orbit-table w-full text-left">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Faulted Asset</th>
                    <th>Region</th>
                    <th>Affected</th>
                    <th>Detected At</th>
                    <th>Status</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {outages.map((o) => (
                    <tr key={o.id}>
                      <td className="font-mono">#{o.id}</td>
                      <td className="font-medium" style={{ color: "var(--text)" }}>
                        {o.target_label}
                      </td>
                      <td>{o.affected_region || "—"}</td>
                      <td className="font-mono font-semibold" style={{ color: "var(--warning)" }}>
                        {o.affected_customers_count}
                      </td>
                      <td className="font-mono">
                        {new Date(o.detected_at).toLocaleString()}
                      </td>
                      <td>
                        <StatusBadge status={o.status} />
                      </td>
                      <td>
                        <button
                          type="button"
                          onClick={() => handleInspectAffected(o.id)}
                          className="text-[11px] font-semibold underline-offset-2 hover:underline"
                          style={{ color: "var(--text)" }}
                        >
                          {selectedOutageId === o.id ? "Hide" : "View Customers"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </DashboardCard>

        {selectedOutageId !== null ? (
          <DashboardCard
            title={`Affected Customers — Outage #${selectedOutageId}`}
            subtitle={`${affectedCustomers.length} de-energized`}
            colSpan="md:col-span-12"
          >
            {affectedCustomers.length === 0 ? (
              <p className="text-[12px]" style={{ color: "var(--text-3)" }}>
                No customers lost energization (alternate closed tie path available or no customers attached).
              </p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {affectedCustomers.map((c) => (
                  <div
                    key={c.customer_id}
                    className="rounded-lg p-2.5"
                    style={{
                      background: "var(--bg-2)",
                      border: "1px solid var(--border)",
                    }}
                  >
                    <p className="text-[12px] font-medium" style={{ color: "var(--text)" }}>
                      {c.display_name}
                    </p>
                    <p className="font-mono text-[10px]" style={{ color: "var(--text-3)" }}>
                      {c.customer_number} · {c.transformer_code} ({c.customer_category})
                    </p>
                  </div>
                ))}
              </div>
            )}
          </DashboardCard>
        ) : null}
      </div>
    </AppShell>
  );
}
