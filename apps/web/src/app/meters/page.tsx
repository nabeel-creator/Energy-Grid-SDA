"use client";

import { useCallback, useEffect, useState } from "react";

import { AppShell } from "@/components/layout/AppShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { listMeters } from "@/services/meters";
import type { Meter } from "@/types/api";

export default function SmartMetersPage() {
  const [meters, setMeters] = useState<Meter[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMeters = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listMeters({
        search: search || undefined,
        status: statusFilter || undefined,
      });
      setMeters(res.results);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load smart meters.");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    loadMeters();
  }, [loadMeters]);

  return (
    <AppShell title="Smart Meters">
      <div className="space-y-4">
        <div className="flex flex-wrap gap-3">
          <input
            type="search"
            placeholder="Search serial or customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-64 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white focus:border-emerald-500 focus:outline-none"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white focus:border-emerald-500 focus:outline-none"
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="maintenance">Maintenance</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        {error ? (
          <div className="rounded-lg border border-rose-800 bg-rose-950/40 p-3 text-xs text-rose-300">
            {error}
          </div>
        ) : loading ? (
          <p className="text-sm text-slate-400">Loading smart meters...</p>
        ) : meters.length === 0 ? (
          <p className="text-sm text-slate-400">No smart meters found.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-900/60">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="px-4 py-2.5">Serial Number</th>
                  <th className="px-4 py-2.5">Customer Number</th>
                  <th className="px-4 py-2.5">Customer Name</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Installed At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {meters.map((m) => (
                  <tr key={m.id}>
                    <td className="px-4 py-2.5 font-mono text-slate-200">{m.serial_number}</td>
                    <td className="px-4 py-2.5 font-mono text-slate-300">
                      {m.customer_number}
                    </td>
                    <td className="px-4 py-2.5 text-slate-200">{m.customer_name}</td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={m.status} />
                    </td>
                    <td className="px-4 py-2.5 text-slate-400">
                      {new Date(m.installed_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppShell>
  );
}
