"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity } from "lucide-react";

import { AppShell } from "@/components/layout/AppShell";
import { DashboardCard } from "@/components/ui/DashboardCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { listMeterReadings, listMeters } from "@/services/meters";
import type { Meter, MeterReading } from "@/types/api";

export default function MeterReadingsPage() {
  const [readings, setReadings] = useState<MeterReading[]>([]);
  const [meters, setMeters] = useState<Meter[]>([]);
  const [meterId, setMeterId] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listMeters()
      .then((res) => setMeters(res.results))
      .catch(() => {});
  }, []);

  const loadReadings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listMeterReadings({
        meter: meterId || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
      });
      setReadings(res.results);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load meter readings.");
    } finally {
      setLoading(false);
    }
  }, [meterId, dateFrom, dateTo]);

  useEffect(() => {
    loadReadings();
  }, [loadReadings]);

  return (
    <AppShell
      title="Meter Readings"
      greeting="Time-Series Telemetry · Redpanda meter.readings.v1"
      headerActionLabel="Refresh"
      onHeaderAction={loadReadings}
    >
      <div className="p-4 space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}>
              Meter
            </label>
            <select
              value={meterId}
              onChange={(e) => setMeterId(e.target.value)}
              className="h-8 px-2.5 text-[12px]"
            >
              <option value="">All meters</option>
              {meters.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.serial_number} ({m.customer_number})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}>
              From Date
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="h-8 px-2.5 font-mono text-[12px]"
            />
          </div>

          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}>
              To Date
            </label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="h-8 px-2.5 font-mono text-[12px]"
            />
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

        <DashboardCard
          title="Ingested Readings"
          subtitle={`${readings.length} row(s)`}
          colSpan="md:col-span-12"
          noPadding
        >
          {loading ? (
            <p className="p-4 text-[12px] font-mono" style={{ color: "var(--text-3)" }}>
              Loading meter readings...
            </p>
          ) : readings.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon={<Activity className="w-5 h-5" />}
                title="No meter readings match filter"
                description="Run simulate_meter_readings and consume_meter_events to ingest synthetic telemetry into PostgreSQL."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="orbit-table w-full text-left">
                <thead>
                  <tr>
                    <th>Meter</th>
                    <th>Timestamp</th>
                    <th>Energy (kWh)</th>
                    <th>Voltage (V)</th>
                    <th>Current (A)</th>
                    <th>Event ID</th>
                  </tr>
                </thead>
                <tbody>
                  {readings.map((r) => (
                    <tr key={r.id}>
                      <td className="font-mono font-medium" style={{ color: "var(--text)" }}>
                        {r.meter_serial}
                      </td>
                      <td className="font-mono">
                        {new Date(r.reading_timestamp).toLocaleString()}
                      </td>
                      <td className="font-mono font-semibold" style={{ color: "var(--success)" }}>
                        {r.energy_kwh}
                      </td>
                      <td className="font-mono">{r.voltage_v ?? "—"}</td>
                      <td className="font-mono">{r.current_a ?? "—"}</td>
                      <td className="font-mono text-[10px]" style={{ color: "var(--text-3)" }}>
                        {r.event_id}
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
