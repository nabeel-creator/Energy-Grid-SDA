"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

import { AppShell } from "@/components/layout/AppShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  createTariff,
  generateBill,
  listCustomerBills,
  listTariffs,
} from "@/services/billing";
import { listCustomers } from "@/services/grid";
import type { BillItem, Customer, TariffItem } from "@/types/api";

export default function BillingPage() {
  const [tariffs, setTariffs] = useState<TariffItem[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [bills, setBills] = useState<BillItem[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [selectedTariffId, setSelectedTariffId] = useState("");
  const [periodStart, setPeriodStart] = useState("2026-12-01");
  const [periodEnd, setPeriodEnd] = useState("2026-12-31");

  const [tariffName, setTariffName] = useState("");
  const [ratePerKwh, setRatePerKwh] = useState("0.1500");
  const [fixedCharge, setFixedCharge] = useState("10.00");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadBase = useCallback(async () => {
    setLoading(true);
    try {
      const [tRes, cRes] = await Promise.all([listTariffs(), listCustomers()]);
      setTariffs(tRes.results);
      setCustomers(cRes.results);
      if (tRes.results.length > 0 && !selectedTariffId) {
        setSelectedTariffId(String(tRes.results[0].id));
      }
      if (cRes.results.length > 0 && !selectedCustomerId) {
        setSelectedCustomerId(String(cRes.results[0].id));
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load tariffs and customers.");
    } finally {
      setLoading(false);
    }
  }, [selectedTariffId, selectedCustomerId]);

  useEffect(() => {
    loadBase();
  }, [loadBase]);

  useEffect(() => {
    if (!selectedCustomerId) return;
    listCustomerBills(Number(selectedCustomerId))
      .then((res) => setBills(res.results))
      .catch(() => {});
  }, [selectedCustomerId]);

  async function handleCreateTariff(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await createTariff({
        name: tariffName,
        rate_per_kwh: ratePerKwh,
        fixed_charge: fixedCharge,
        effective_start_date: periodStart,
        is_active: true,
      });
      setTariffName("");
      await loadBase();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create tariff.");
    }
  }

  async function handleGenerateBill(e: FormEvent) {
    e.preventDefault();
    if (!selectedCustomerId || !selectedTariffId) return;
    setError(null);
    try {
      await generateBill({
        customer_id: Number(selectedCustomerId),
        tariff_id: Number(selectedTariffId),
        billing_period_start: periodStart,
        billing_period_end: periodEnd,
      });
      const res = await listCustomerBills(Number(selectedCustomerId));
      setBills(res.results);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate bill.");
    }
  }

  return (
    <AppShell title="Tariff & Billing">
      <div className="space-y-6">
        <div className="grid gap-4 lg:grid-cols-2">
          <form
            onSubmit={handleCreateTariff}
            className="space-y-3 rounded-lg border border-slate-800 bg-slate-900/60 p-4"
          >
            <h2 className="text-sm font-semibold text-white">Create Tariff</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs text-slate-400">Tariff Name</label>
                <input
                  required
                  value={tariffName}
                  onChange={(e) => setTariffName(e.target.value)}
                  placeholder="Standard Residential"
                  className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400">Rate ($/kWh)</label>
                <input
                  required
                  type="number"
                  step="0.0001"
                  min="0"
                  value={ratePerKwh}
                  onChange={(e) => setRatePerKwh(e.target.value)}
                  className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400">Fixed Charge ($)</label>
                <input
                  required
                  type="number"
                  step="0.01"
                  min="0"
                  value={fixedCharge}
                  onChange={(e) => setFixedCharge(e.target.value)}
                  className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                />
              </div>
            </div>
            <button
              type="submit"
              className="rounded bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              Add Tariff
            </button>
          </form>

          <form
            onSubmit={handleGenerateBill}
            className="space-y-3 rounded-lg border border-slate-800 bg-slate-900/60 p-4"
          >
            <h2 className="text-sm font-semibold text-white">Generate Customer Bill</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-slate-400">Customer</label>
                <select
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                >
                  <option value="">Select customer...</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.customer_number} - {c.display_name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400">Tariff</label>
                <select
                  value={selectedTariffId}
                  onChange={(e) => setSelectedTariffId(e.target.value)}
                  className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                >
                  <option value="">Select tariff...</option>
                  {tariffs.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} (${t.rate_per_kwh}/kWh)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400">Period Start</label>
                <input
                  type="date"
                  value={periodStart}
                  onChange={(e) => setPeriodStart(e.target.value)}
                  className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400">Period End</label>
                <input
                  type="date"
                  value={periodEnd}
                  onChange={(e) => setPeriodEnd(e.target.value)}
                  className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={!selectedCustomerId || !selectedTariffId}
              className="rounded bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
            >
              Generate / Recalculate Bill
            </button>
          </form>
        </div>

        {error ? (
          <div className="rounded-lg border border-rose-800 bg-rose-950/40 p-3 text-xs text-rose-300">
            {error}
          </div>
        ) : null}

        {loading ? (
          <p className="text-sm text-slate-400">Loading billing data...</p>
        ) : (
          <section className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
            <h2 className="mb-3 text-sm font-semibold text-white">Customer Bills</h2>
            {bills.length === 0 ? (
              <p className="text-xs text-slate-400">No bills generated for this customer yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-800 text-slate-400">
                    <tr>
                      <th className="py-2 pr-4">Period</th>
                      <th className="py-2 pr-4">Tariff</th>
                      <th className="py-2 pr-4">Consumption (kWh)</th>
                      <th className="py-2 pr-4">Energy ($)</th>
                      <th className="py-2 pr-4">Fixed ($)</th>
                      <th className="py-2 pr-4">Total ($)</th>
                      <th className="py-2 pr-4">Rev</th>
                      <th className="py-2 pr-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {bills.map((b) => (
                      <tr key={b.id}>
                        <td className="py-2 pr-4 text-slate-300">
                          {b.billing_period_start} → {b.billing_period_end}
                        </td>
                        <td className="py-2 pr-4 text-slate-200">{b.tariff_name}</td>
                        <td className="py-2 pr-4 font-mono text-slate-300">
                          {b.total_consumption_kwh}
                        </td>
                        <td className="py-2 pr-4 font-mono text-slate-300">{b.energy_charge}</td>
                        <td className="py-2 pr-4 font-mono text-slate-300">{b.fixed_charge}</td>
                        <td className="py-2 pr-4 font-mono font-semibold text-emerald-300">
                          {b.total_amount}
                        </td>
                        <td className="py-2 pr-4 font-mono text-slate-400">
                          v{b.revision_number}
                        </td>
                        <td className="py-2 pr-4">
                          <StatusBadge status={b.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </div>
    </AppShell>
  );
}
