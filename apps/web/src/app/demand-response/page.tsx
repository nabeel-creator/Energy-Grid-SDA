"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

import { AppShell } from "@/components/layout/AppShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  activateDemandResponseEvent,
  createDemandResponseEvent,
  listDemandResponseEvents,
} from "@/services/demand-response";
import type { DemandResponseEventItem } from "@/types/api";

export default function DemandResponsePage() {
  const [events, setEvents] = useState<DemandResponseEventItem[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [targetKw, setTargetKw] = useState("50.00");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listDemandResponseEvents();
      setEvents(res.results);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load DR events.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const now = new Date();
    const end = new Date(now.getTime() + 2 * 60 * 60 * 1000);
    try {
      await createDemandResponseEvent({
        title,
        start_time: now.toISOString(),
        end_time: end.toISOString(),
        target_reduction_kw: targetKw,
      });
      setTitle("");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create DR event.");
    }
  }

  async function handleActivate(eventId: number) {
    setError(null);
    try {
      await activateDemandResponseEvent(eventId);
      setSelectedEventId(eventId);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to activate DR event.");
    }
  }

  const selectedEvent = events.find((ev) => ev.id === selectedEventId);

  return (
    <AppShell title="Demand Response">
      <div className="space-y-6">
        <form
          onSubmit={handleCreate}
          className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-800 bg-slate-900/60 p-4"
        >
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs text-slate-400">Event Title</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Evening Peak Shaving"
              className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400">Target Reduction (kW)</label>
            <input
              required
              type="number"
              step="0.01"
              min="0.01"
              value={targetKw}
              onChange={(e) => setTargetKw(e.target.value)}
              className="mt-1 w-40 rounded border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
            />
          </div>
          <button
            type="submit"
            className="rounded bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
          >
            Schedule DR Event
          </button>
        </form>

        {error ? (
          <div className="rounded-lg border border-rose-800 bg-rose-950/40 p-3 text-xs text-rose-300">
            {error}
          </div>
        ) : null}

        {loading ? (
          <p className="text-sm text-slate-400">Loading demand response events...</p>
        ) : events.length === 0 ? (
          <p className="text-sm text-slate-400">No demand response events scheduled.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-900/60">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="px-4 py-2.5">Title</th>
                  <th className="px-4 py-2.5">Target (kW)</th>
                  <th className="px-4 py-2.5">Expected / Actual (kW)</th>
                  <th className="px-4 py-2.5">Fairness Spread</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {events.map((ev) => (
                  <tr key={ev.id}>
                    <td className="px-4 py-2.5 font-medium text-white">{ev.title}</td>
                    <td className="px-4 py-2.5 font-mono text-slate-300">
                      {ev.target_reduction_kw}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-emerald-300">
                      {ev.expected_reduction_kw} / {ev.actual_reduction_kw}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-300">
                      {ev.fairness_spread_pct}%
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={ev.status} />
                    </td>
                    <td className="px-4 py-2.5 space-x-3">
                      {ev.status === "scheduled" ? (
                        <button
                          type="button"
                          onClick={() => handleActivate(ev.id)}
                          className="text-sky-400 hover:underline"
                        >
                          Allocate &amp; Activate
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedEventId(selectedEventId === ev.id ? null : ev.id)
                        }
                        className="text-emerald-400 hover:underline"
                      >
                        {selectedEventId === ev.id ? "Hide" : "Participants"} (
                        {ev.participations.length})
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {selectedEvent ? (
          <section className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
            <h2 className="mb-3 text-sm font-semibold text-white">
              Participating Customers — {selectedEvent.title}
            </h2>
            {selectedEvent.participations.length === 0 ? (
              <p className="text-xs text-slate-400">
                Activate the event to allocate flexible load across eligible customers.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-800 text-slate-400">
                    <tr>
                      <th className="py-2 pr-4">Customer</th>
                      <th className="py-2 pr-4">Category</th>
                      <th className="py-2 pr-4">Flexible Load (kW)</th>
                      <th className="py-2 pr-4">Requested (kW)</th>
                      <th className="py-2 pr-4">Achieved (kW)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {selectedEvent.participations.slice(0, 20).map((p) => (
                      <tr key={p.id}>
                        <td className="py-2 pr-4 text-slate-200">
                          {p.customer_number} — {p.display_name}
                        </td>
                        <td className="py-2 pr-4 capitalize text-slate-400">
                          {p.customer_category}
                        </td>
                        <td className="py-2 pr-4 font-mono text-slate-300">
                          {p.eligible_flexible_load_kw}
                        </td>
                        <td className="py-2 pr-4 font-mono text-sky-300">
                          {p.requested_reduction_kw}
                        </td>
                        <td className="py-2 pr-4 font-mono text-emerald-300">
                          {p.achieved_reduction_kw}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ) : null}
      </div>
    </AppShell>
  );
}
