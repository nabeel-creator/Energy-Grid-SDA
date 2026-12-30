"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { SlidersHorizontal } from "lucide-react";

import { AppShell } from "@/components/layout/AppShell";
import { DashboardCard } from "@/components/ui/DashboardCard";
import { EmptyState } from "@/components/ui/EmptyState";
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
    <AppShell
      title="Demand Response"
      greeting="Proportional Flexible Load Allocation · Fairness Spread"
    >
      <div className="p-4 grid grid-cols-1 md:grid-cols-12 gap-4">
        <DashboardCard title="Schedule DR Event" colSpan="md:col-span-12">
          <form onSubmit={handleCreate} className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}>
                Event Title
              </label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Evening Peak Shaving"
                className="h-8 w-full px-3 text-[12px]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}>
                Target Reduction (kW)
              </label>
              <input
                required
                type="number"
                step="0.01"
                min="0.01"
                value={targetKw}
                onChange={(e) => setTargetKw(e.target.value)}
                className="h-8 w-40 px-2.5 font-mono"
              />
            </div>
            <button
              type="submit"
              className="h-8 rounded-lg px-4 text-xs font-bold transition-opacity hover:opacity-85"
              style={{
                background: "var(--text)",
                color: "var(--bg)",
                fontFamily: "var(--font-syne)",
              }}
            >
              Schedule Event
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
          title="Demand Response Events"
          subtitle={`${events.length} event(s)`}
          colSpan="md:col-span-12"
          noPadding
        >
          {loading ? (
            <p className="p-4 text-[12px] font-mono" style={{ color: "var(--text-3)" }}>
              Loading demand response events...
            </p>
          ) : events.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon={<SlidersHorizontal className="w-5 h-5" />}
                title="No demand response events"
                description="Schedule a peak-shaving event above to proportionally allocate flexible load reduction."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="orbit-table w-full text-left">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Target (kW)</th>
                    <th>Expected / Actual</th>
                    <th>Fairness Spread</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map((ev) => (
                    <tr key={ev.id}>
                      <td className="font-medium" style={{ color: "var(--text)" }}>
                        {ev.title}
                      </td>
                      <td className="font-mono">{ev.target_reduction_kw}</td>
                      <td className="font-mono" style={{ color: "var(--success)" }}>
                        {ev.expected_reduction_kw} / {ev.actual_reduction_kw} kW
                      </td>
                      <td className="font-mono">{ev.fairness_spread_pct}%</td>
                      <td>
                        <StatusBadge status={ev.status} />
                      </td>
                      <td className="space-x-3 whitespace-nowrap">
                        {ev.status === "scheduled" ? (
                          <button
                            type="button"
                            onClick={() => handleActivate(ev.id)}
                            className="text-[11px] font-semibold underline-offset-2 hover:underline"
                            style={{ color: "var(--text)" }}
                          >
                            Activate
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedEventId(selectedEventId === ev.id ? null : ev.id)
                          }
                          className="text-[11px] font-semibold underline-offset-2 hover:underline"
                          style={{ color: "var(--text-2)" }}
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
        </DashboardCard>

        {selectedEvent ? (
          <DashboardCard
            title={`Participating Customers — ${selectedEvent.title}`}
            subtitle={`${selectedEvent.participations.length} customer(s)`}
            colSpan="md:col-span-12"
            noPadding
          >
            {selectedEvent.participations.length === 0 ? (
              <p className="p-4 text-[12px]" style={{ color: "var(--text-3)" }}>
                Activate the event to allocate flexible load across eligible customers.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="orbit-table w-full text-left">
                  <thead>
                    <tr>
                      <th>Customer</th>
                      <th>Category</th>
                      <th>Flexible Load (kW)</th>
                      <th>Requested (kW)</th>
                      <th>Achieved (kW)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedEvent.participations.slice(0, 20).map((p) => (
                      <tr key={p.id}>
                        <td style={{ color: "var(--text)" }}>
                          <span className="font-mono">{p.customer_number}</span> — {p.display_name}
                        </td>
                        <td className="capitalize">{p.customer_category}</td>
                        <td className="font-mono">{p.eligible_flexible_load_kw}</td>
                        <td className="font-mono">{p.requested_reduction_kw}</td>
                        <td className="font-mono font-semibold" style={{ color: "var(--success)" }}>
                          {p.achieved_reduction_kw}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </DashboardCard>
        ) : null}
      </div>
    </AppShell>
  );
}
