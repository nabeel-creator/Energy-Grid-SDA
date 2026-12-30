"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Sun } from "lucide-react";

import { AppShell } from "@/components/layout/AppShell";
import { DashboardCard } from "@/components/ui/DashboardCard";
import { EmptyState } from "@/components/ui/EmptyState";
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

  const [name, setName] = useState("");
  const [unitType, setUnitType] = useState<"solar" | "battery">("solar");
  const [ratedPower, setRatedPower] = useState("100.00");
  const [batteryCap, setBatteryCap] = useState("200.00");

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
    <AppShell
      title="DER Management"
      greeting="Simulated Solar PV & Battery Storage"
    >
      <div className="p-4 grid grid-cols-1 md:grid-cols-12 gap-4">
        <DashboardCard title="Register DER Unit" colSpan="md:col-span-6">
          <form onSubmit={handleCreateUnit} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}>
                  Unit Name
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Solar Array North-1"
                  className="h-8 w-full px-2.5"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}>
                  Type
                </label>
                <select
                  value={unitType}
                  onChange={(e) => setUnitType(e.target.value as "solar" | "battery")}
                  className="h-8 w-full px-2.5"
                >
                  <option value="solar">Solar PV</option>
                  <option value="battery">Battery Storage</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}>
                  Rated Power (kW)
                </label>
                <input
                  required
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={ratedPower}
                  onChange={(e) => setRatedPower(e.target.value)}
                  className="h-8 w-full px-2.5 font-mono"
                />
              </div>
              {unitType === "battery" ? (
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}>
                    Capacity (kWh)
                  </label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={batteryCap}
                    onChange={(e) => setBatteryCap(e.target.value)}
                    className="h-8 w-full px-2.5 font-mono"
                  />
                </div>
              ) : null}
            </div>
            <button
              type="submit"
              className="h-8 rounded-lg px-3.5 text-xs font-bold transition-opacity hover:opacity-85"
              style={{
                background: "var(--text)",
                color: "var(--bg)",
                fontFamily: "var(--font-syne)",
              }}
            >
              Add DER Unit
            </button>
          </form>
        </DashboardCard>

        <DashboardCard title="Simulate DER Dispatch" colSpan="md:col-span-6">
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}>
                  Target Unit
                </label>
                <select
                  value={selectedUnitId}
                  onChange={(e) => setSelectedUnitId(e.target.value)}
                  className="h-8 w-full px-2.5"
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
                <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}>
                  Power (kW)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={dispatchPower}
                  onChange={(e) => setDispatchPower(e.target.value)}
                  className="h-8 w-full px-2.5 font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}>
                  Duration (h)
                </label>
                <input
                  type="number"
                  step="0.25"
                  min="0.25"
                  value={durationHours}
                  onChange={(e) => setDurationHours(e.target.value)}
                  className="h-8 w-full px-2.5 font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}>
                  Weather / Hour
                </label>
                <div className="flex gap-2">
                  <select
                    value={weather}
                    onChange={(e) => setWeather(e.target.value)}
                    className="h-8 w-full px-2"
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
                    className="h-8 w-16 px-2 font-mono"
                  />
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {selectedUnit?.unit_type === "solar" ? (
                <button
                  type="button"
                  onClick={() => handleDispatch("solar_generation")}
                  className="h-8 rounded-lg px-3.5 text-xs font-bold transition-opacity hover:opacity-85"
                  style={{
                    background: "var(--text)",
                    color: "var(--bg)",
                    fontFamily: "var(--font-syne)",
                  }}
                >
                  Simulate Solar Generation
                </button>
              ) : null}
              {selectedUnit?.unit_type === "battery" ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleDispatch("charge")}
                    className="h-8 rounded-lg px-3.5 text-xs font-bold"
                    style={{
                      background: "var(--bg-3)",
                      border: "1px solid var(--border-2)",
                      color: "var(--text)",
                      fontFamily: "var(--font-syne)",
                    }}
                  >
                    Charge Battery
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDispatch("discharge")}
                    className="h-8 rounded-lg px-3.5 text-xs font-bold transition-opacity hover:opacity-85"
                    style={{
                      background: "var(--text)",
                      color: "var(--bg)",
                      fontFamily: "var(--font-syne)",
                    }}
                  >
                    Discharge Battery
                  </button>
                </>
              ) : null}
            </div>
          </div>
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
          title="Registered DER Units"
          subtitle={`${units.length} unit(s)`}
          colSpan="md:col-span-12"
          noPadding
        >
          {loading ? (
            <p className="p-4 text-[12px] font-mono" style={{ color: "var(--text-3)" }}>
              Loading DER units...
            </p>
          ) : units.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon={<Sun className="w-5 h-5" />}
                title="No DER units registered"
                description="Register a simulated Solar PV array or Battery Storage unit above."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="orbit-table w-full text-left">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Type</th>
                    <th>Rated Power</th>
                    <th>Battery SoC / Cap</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {units.map((u) => (
                    <tr key={u.id}>
                      <td className="font-medium" style={{ color: "var(--text)" }}>
                        {u.name}
                      </td>
                      <td className="uppercase font-mono text-[11px]">{u.unit_type}</td>
                      <td className="font-mono" style={{ color: "var(--success)" }}>
                        {u.rated_power_kw} kW
                      </td>
                      <td className="font-mono">
                        {u.unit_type === "battery"
                          ? `${u.state_of_charge_kwh} / ${u.battery_capacity_kwh ?? 0} kWh`
                          : "—"}
                      </td>
                      <td>
                        <StatusBadge status={u.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </DashboardCard>

        <DashboardCard
          title="Dispatch History"
          subtitle={`${dispatches.length} event(s)`}
          colSpan="md:col-span-12"
          noPadding
        >
          {dispatches.length === 0 ? (
            <p className="p-4 text-[12px]" style={{ color: "var(--text-3)" }}>
              No DER dispatches recorded yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="orbit-table w-full text-left">
                <thead>
                  <tr>
                    <th>Unit</th>
                    <th>Action</th>
                    <th>Requested (kW)</th>
                    <th>Simulated (kWh)</th>
                    <th>Status</th>
                    <th>Safety Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {dispatches.map((d) => (
                    <tr key={d.id}>
                      <td style={{ color: "var(--text)" }}>{d.der_unit_name}</td>
                      <td className="font-mono">{d.dispatch_type}</td>
                      <td className="font-mono">{d.requested_power_kw}</td>
                      <td className="font-mono font-semibold" style={{ color: "var(--success)" }}>
                        {d.simulated_energy_kwh}
                      </td>
                      <td>
                        <StatusBadge status={d.status} />
                      </td>
                      <td className="text-[11px]" style={{ color: "var(--text-3)" }}>
                        {d.safety_reason}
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
