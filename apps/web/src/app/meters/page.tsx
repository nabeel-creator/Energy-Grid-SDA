"use client";

import { useCallback, useEffect, useState } from "react";
import { Gauge } from "lucide-react";

import { AppShell } from "@/components/layout/AppShell";
import { DashboardCard } from "@/components/ui/DashboardCard";
import { EmptyState } from "@/components/ui/EmptyState";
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
    <AppShell
      title="Smart Meters"
      greeting="Meter Registry · 1-to-1 Customer Mapping"
    >
      <div className="p-4 space-y-4">
        <div className="flex flex-wrap gap-2">
          <input
            type="search"
            placeholder="Search serial or customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-8 w-64 px-3 text-[12px]"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-8 px-2.5 text-[12px]"
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="maintenance">Maintenance</option>
            <option value="inactive">Inactive</option>
          </select>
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

        <DashboardCard
          title="Registered Smart Meters"
          subtitle={`${meters.length} meter(s)`}
          colSpan="md:col-span-12"
          noPadding
        >
          {loading ? (
            <p className="p-4 text-[12px] font-mono" style={{ color: "var(--text-3)" }}>
              Loading smart meters...
            </p>
          ) : meters.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon={<Gauge className="w-5 h-5" />}
                title="No smart meters found"
                description="Run seed_demo_data or register a smart meter linked to a customer."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="orbit-table w-full text-left">
                <thead>
                  <tr>
                    <th>Serial Number</th>
                    <th>Customer #</th>
                    <th>Customer Name</th>
                    <th>Status</th>
                    <th>Installed</th>
                  </tr>
                </thead>
                <tbody>
                  {meters.map((m) => (
                    <tr key={m.id}>
                      <td className="font-mono font-medium" style={{ color: "var(--text)" }}>
                        {m.serial_number}
                      </td>
                      <td className="font-mono">{m.customer_number}</td>
                      <td style={{ color: "var(--text)" }}>{m.customer_name}</td>
                      <td>
                        <StatusBadge status={m.status} />
                      </td>
                      <td className="font-mono">
                        {new Date(m.installed_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </DashboardCard>
      </div>
    </AppShell>
  );
}
