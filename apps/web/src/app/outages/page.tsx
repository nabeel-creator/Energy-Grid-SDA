"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

import { AppShell } from "@/components/layout/AppShell";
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
    <AppShell title="Outage Management">
      <div className="space-y-6">
        <form
          onSubmit={handleSimulateFault}
          className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-800 bg-slate-900/60 p-4"
        >
          <div>
            <label className="block text-xs text-slate-400">Simulate Fault on Feeder</label>
            <select
              required
              value={selectedFeederId}
              onChange={(e) => setSelectedFeederId(e.target.value)}
              className="mt-1 rounded border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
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
            <label className="block text-xs text-slate-400">Severity</label>
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value)}
              className="mt-1 rounded border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>

          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs text-slate-400">Description</label>
            <input
              type="text"
              placeholder="Optional fault description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
            />
          </div>

          <button
            type="submit"
            disabled={!selectedFeederId}
            className="rounded bg-rose-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-rose-600 disabled:opacity-50"
          >
            Simulate Fault
          </button>
        </form>

        {error ? (
          <div className="rounded-lg border border-rose-800 bg-rose-950/40 p-3 text-xs text-rose-300">
            {error}
          </div>
        ) : null}

        {loading ? (
          <p className="text-sm text-slate-400">Loading outages...</p>
        ) : outages.length === 0 ? (
          <p className="text-sm text-slate-400">No outages recorded.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-900/60">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="px-4 py-2.5">ID</th>
                  <th className="px-4 py-2.5">Faulted Asset</th>
                  <th className="px-4 py-2.5">Region</th>
                  <th className="px-4 py-2.5">Affected Customers</th>
                  <th className="px-4 py-2.5">Detected At</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {outages.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-2.5 font-mono text-slate-300">#{o.id}</td>
                    <td className="px-4 py-2.5 font-medium text-white">{o.target_label}</td>
                    <td className="px-4 py-2.5 text-slate-300">{o.affected_region || "—"}</td>
                    <td className="px-4 py-2.5 font-mono text-amber-300">
                      {o.affected_customers_count}
                    </td>
                    <td className="px-4 py-2.5 text-slate-400">
                      {new Date(o.detected_at).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="px-4 py-2.5">
                      <button
                        type="button"
                        onClick={() => handleInspectAffected(o.id)}
                        className="text-emerald-400 hover:underline"
                      >
                        {selectedOutageId === o.id ? "Hide Customers" : "View Customers"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {selectedOutageId !== null ? (
          <section className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
            <h2 className="mb-3 text-sm font-semibold text-white">
              Affected Customers — Outage #{selectedOutageId}
            </h2>
            {affectedCustomers.length === 0 ? (
              <p className="text-xs text-slate-400">
                No customers lost energization (alternative path available or no customers attached).
              </p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {affectedCustomers.map((c) => (
                  <div
                    key={c.customer_id}
                    className="rounded border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs"
                  >
                    <p className="font-medium text-slate-200">{c.display_name}</p>
                    <p className="font-mono text-slate-400">
                      {c.customer_number} • {c.transformer_code} ({c.customer_category})
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        ) : null}
      </div>
    </AppShell>
  );
}
