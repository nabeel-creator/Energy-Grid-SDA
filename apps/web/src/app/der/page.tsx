"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

import { AppShell } from "@/components/layout/AppShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  createDERUnit,
  dispatchDERUnit,
  listDERDispatches,
  listDERUnits,
} from "@/services/der";
import type { DERDispatchItem, DERUnitItem } from "@/types/api";

export default function DERManagementPage() {
  const [units, setUnits] = useState<DERUnitItem[]>([]);
  const [dispatches, setDispatches] = useState<DERDispatchItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create DER form
  const [name, setName] = useState("");
  const [unitType, setUnitType] = useState<"solar" | "battery">("solar");
  const [ratedPower, setRatedPower] = useState("100.00");
  const [batteryCap, setBatteryCap] = useState("200.00");

  // Dispatch form
  const [selectedUnitId, setSelectedUnitId] = useState("");
  const [dispatchPower, setDispatchPower] = useState("50.00");
  const [durationHours, setDurationHours] = useState("1.00");
  const [weather, setWeather] = useState("clear");
  const [hourOfDay, setHourOfDay] = useState("12");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [uRes, dRes] = await Promise.all([listDERUnits(), listDERDispatches()]);
      setUnits(uRes.results);
      setDispatches(dRes.results);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load DER units.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCreateUnit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await createDERUnit({
        name,
        unit_type: unitType,
        rated_power_kw: ratedPower,
        battery_capacity_kwh: unitType === "battery" ? batteryCap : undefined,
        state_of_charge_kwh: unitType === "battery" ? "0.00" : undefined,
      });
      setName("");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create DER unit.");
    }
  }

  async function handleDispatch(
    dispatchType: "solar_generation" | "charge" | "discharge",
  ) {
    if (!selectedUnitId) return;
    setError(null);
    try {
      await dispatchDERUnit(Number(selectedUnitId), {
        dispatch_type: dispatchType,
        requested_power_kw: dispatchPower,
        duration_hours: durationHours,
        simulated_weather: weather,
        hour_of_day: Number(hourOfDay),
      });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "DER dispatch rejected.");
    }
  }

  const selectedUnit = units.find((u) => String(u.id) === selectedUnitId);

  return (
    <AppShell title="DER Management (Simulated Solar & Battery)">
      <div className="space-y-6">
        <div className="grid gap-4 lg:grid-cols-2">
          <form
            onSubmit={handleCreateUnit}
            className="space-y-3 rounded-lg border border-slate-800 bg-slate-900/60 p-4"
          >
            <h2 className="text-sm font-semibold text-white">Register Simulated DER Unit</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-slate-400">Unit Name</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Solar Array North-1"
                  className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400">Type</label>
                <select
                  value={unitType}
                  onChange={(e) => setUnitType(e.target.value as "solar" | "battery")}
                  className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                >
                  <option value="solar">Solar PV</option>
                  <option value="battery">Battery Storage</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400">Rated Power (kW)</label>
                <input
                  required
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={ratedPower}
                  onChange={(e) => setRatedPower(e.target.value)}
                  className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                />
              </div>
              {unitType === "battery" ? (
                <div>
                  <label className="block text-xs text-slate-400">Battery Capacity (kWh)</label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={batteryCap}
                    onChange={(e) => setBatteryCap(e.target.value)}
                    className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
              ) : null}
            </div>
            <button
              type="submit"
              className="rounded bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              Add DER Unit
            </button>
          </form>

          <div className="space-y-3 rounded-lg border border-slate-800 bg-slate-900/60 p-4">
            <h2 className="text-sm font-semibold text-white">Simulate DER Dispatch</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-slate-400">Target DER Unit</label>
                <select
                  value={selectedUnitId}
                  onChange={(e) => setSelectedUnitId(e.target.value)}
                  className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                >
                  <option value="">Select unit...</option>
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.unit_type})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400">Power (kW)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={dispatchPower}
                  onChange={(e) => setDispatchPower(e.target.value)}
                  className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400">Duration (hours)</label>
                <input
                  type="number"
                  step="0.25"
                  min="0.25"
                  value={durationHours}
                  onChange={(e) => setDurationHours(e.target.value)}
                  className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400">Weather / Hour (Solar)</label>
                <div className="mt-1 flex gap-2">
                  <select
                    value={weather}
                    onChange={(e) => setWeather(e.target.value)}
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-white"
                  >
                    <option value="clear">Clear</option>
                    <option value="partly_cloudy">Partly Cloudy</option>
                    <option value="overcast">Overcast</option>
                  </select>
                  <input
                    type="number"
                    min="0"
                    max="23"
                    value={hourOfDay}
                    onChange={(e) => setHourOfDay(e.target.value)}
                    className="w-16 rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-white"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {selectedUnit?.unit_type === "solar" ? (
                <button
                  type="button"
                  onClick={() => handleDispatch("solar_generation")}
                  className="rounded bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-500"
                >
                  Simulate Solar Generation
                </button>
              ) : null}
              {selectedUnit?.unit_type === "battery" ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleDispatch("charge")}
                    className="rounded bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-500"
                  >
                    Charge Battery
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDispatch("discharge")}
                    className="rounded bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                  >
                    Discharge Battery
                  </button>
                </>
              ) : null}
            </div>
          </div>
        </div>

        {error ? (
          <div className="rounded-lg border border-rose-800 bg-rose-950/40 p-3 text-xs text-rose-300">
            {error}
          </div>
        ) : null}

        {loading ? (
          <p className="text-sm text-slate-400">Loading DER resources...</p>
        ) : (
          <>
            <section className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-900/60">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="px-4 py-2.5">Name</th>
                    <th className="px-4 py-2.5">Type</th>
                    <th className="px-4 py-2.5">Rated Power</th>
                    <th className="px-4 py-2.5">Battery SoC / Cap</th>
                    <th className="px-4 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {units.map((u) => (
                    <tr key={u.id}>
                      <td className="px-4 py-2.5 font-medium text-white">{u.name}</td>
                      <td className="px-4 py-2.5 uppercase text-slate-300">{u.unit_type}</td>
                      <td className="px-4 py-2.5 font-mono text-emerald-300">
                        {u.rated_power_kw} kW
                      </td>
                      <td className="px-4 py-2.5 font-mono text-slate-300">
                        {u.unit_type === "battery"
                          ? `${u.state_of_charge_kwh} / ${u.battery_capacity_kwh ?? 0} kWh`
                          : "—"}
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusBadge status={u.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
              <h2 className="mb-3 text-sm font-semibold text-white">Dispatch History</h2>
              {dispatches.length === 0 ? (
                <p className="text-xs text-slate-400">No DER dispatches recorded yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-800 text-slate-400">
                      <tr>
                        <th className="py-2 pr-4">Unit</th>
                        <th className="py-2 pr-4">Action</th>
                        <th className="py-2 pr-4">Requested (kW)</th>
                        <th className="py-2 pr-4">Simulated (kWh)</th>
                        <th className="py-2 pr-4">Status</th>
                        <th className="py-2 pr-4">Safety Reason</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {dispatches.map((d) => (
                        <tr key={d.id}>
                          <td className="py-2 pr-4 text-white">{d.der_unit_name}</td>
                          <td className="py-2 pr-4 font-mono text-slate-300">{d.dispatch_type}</td>
                          <td className="py-2 pr-4 font-mono text-slate-300">
                            {d.requested_power_kw}
                          </td>
                          <td className="py-2 pr-4 font-mono text-emerald-300">
                            {d.simulated_energy_kwh}
                          </td>
                          <td className="py-2 pr-4">
                            <StatusBadge status={d.status} />
                          </td>
                          <td className="py-2 pr-4 text-slate-400">{d.safety_reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </AppShell>
  );
}
