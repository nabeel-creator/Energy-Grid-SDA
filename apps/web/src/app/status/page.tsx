"use client";

import { useCallback, useEffect, useState } from "react";

import { AppShell } from "@/components/layout/AppShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { fetchSystemStatus } from "@/services/system";
import type { SystemStatusResponse } from "@/types/api";

export default function SystemStatusPage() {
  const [statusData, setStatusData] = useState<SystemStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchSystemStatus();
      setStatusData(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to check system status.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  return (
    <AppShell title="System Status">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-xs text-slate-400">
            Live dependency verification reported by the backend API.
          </p>
          <button
            type="button"
            onClick={loadStatus}
            className="rounded border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            Re-check Dependencies
          </button>
        </div>

        {error ? (
          <div className="rounded-lg border border-rose-800 bg-rose-950/40 p-4 text-sm text-rose-300">
            {error}
          </div>
        ) : loading ? (
          <p className="text-sm text-slate-400">Checking dependencies...</p>
        ) : statusData ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {Object.entries(statusData.dependencies).map(([key, dep]) => (
              <div
                key={key}
                className="rounded-lg border border-slate-800 bg-slate-900/60 p-4"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold uppercase tracking-wide text-white">
                    {key.replace("_", " ")}
                  </h2>
                  <StatusBadge status={dep.status} />
                </div>
                <p className="mt-2 text-xs text-slate-400">{dep.detail}</p>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}
