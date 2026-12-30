"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle, Cpu, AlertTriangle } from "lucide-react";

import { AppShell } from "@/components/layout/AppShell";
import { DashboardCard } from "@/components/ui/DashboardCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TodayGlance } from "@/components/ui/TodayGlance";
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

  const entries = statusData ? Object.entries(statusData.dependencies) : [];
  const healthyCount = entries.filter(([, d]) => d.status === "healthy").length;

  return (
    <AppShell
      title="System Status"
      greeting="Live Dependency Probes · Verified Runtime State"
      headerActionLabel="Re-check"
      onHeaderAction={loadStatus}
    >
      {statusData ? (
        <TodayGlance
          label="Health"
          pills={[
            {
              icon: healthyCount === entries.length ? <CheckCircle size={12} /> : <AlertTriangle size={12} />,
              label: "healthy",
              value: `${healthyCount}/${entries.length}`,
              accent:
                healthyCount === entries.length
                  ? "success"
                  : healthyCount === 0
                    ? "danger"
                    : "warning",
            },
            {
              icon: <Cpu size={12} />,
              label: "mode",
              value: statusData.simulation_mode,
              accent: "success",
            },
          ]}
        />
      ) : null}

      <div className="p-4">
        {error ? (
          <div
            className="rounded-xl p-4 text-[12px]"
            style={{
              background: "rgba(239, 68, 68, 0.08)",
              border: "1px solid var(--danger)",
              color: "var(--danger)",
            }}
          >
            {error}
          </div>
        ) : loading ? (
          <p className="text-[12px] font-mono" style={{ color: "var(--text-3)" }}>
            Checking live dependencies...
          </p>
        ) : statusData ? (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            {entries.map(([key, dep]) => (
              <DashboardCard
                key={key}
                title={key.replaceAll("_", " ").toUpperCase()}
                colSpan="md:col-span-6"
                headerRight={<StatusBadge status={dep.status} />}
              >
                <p className="font-mono text-[12px]" style={{ color: "var(--text-2)" }}>
                  {dep.detail}
                </p>
              </DashboardCard>
            ))}
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}
