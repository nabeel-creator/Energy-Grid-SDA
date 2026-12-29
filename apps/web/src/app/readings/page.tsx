"use client";

import { useCallback, useEffect, useState } from "react";

import { AppShell } from "@/components/layout/AppShell";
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
    <AppShell title="Meter Readings">
      <div className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-xs text-slate-400">Meter</label>
            <select
              value={meterId}
              onChange={(e) => setMeterId(e.target.value)}
              className="mt-1 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white"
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
            <label className="block text-xs text-slate-400">From Date</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="mt-1 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400">To Date</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="mt-1 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white"
            />
          </div>

          <button
            type="button"
            onClick={loadReadings}
            className="rounded border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            Refresh
          </button>
        </div>

        {error ? (
          <div className="rounded-lg border border-rose-800 bg-rose-950/40 p-3 text-xs text-rose-300">
            {error}
          </div>
        ) : loading ? (
          <p className="text-sm text-slate-400">Loading meter readings...</p>
        ) : readings.length === 0 ? (
          <p className="text-sm text-slate-400">No meter readings match the current filter.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-900/60">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="px-4 py-2.5">Meter</th>
                  <th className="px-4 py-2.5">Reading Timestamp</th>
                  <th className="px-4 py-2.5">Energy (kWh)</th>
                  <th className="px-4 py-2.5">Voltage (V)</th>
                  <th className="px-4 py-2.5">Current (A)</th>
                  <th className="px-4 py-2.5">Event ID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {readings.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-2.5 font-mono text-slate-200">{r.meter_serial}</td>
                    <td className="px-4 py-2.5 text-slate-300">
                      {new Date(r.reading_timestamp).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-emerald-300">{r.energy_kwh}</td>
                    <td className="px-4 py-2.5 font-mono text-slate-300">
                      {r.voltage_v ?? "—"}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-300">
                      {r.current_a ?? "—"}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-400">{r.event_id}</td>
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
