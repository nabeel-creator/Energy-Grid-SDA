"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Receipt } from "lucide-react";

import { AppShell } from "@/components/layout/AppShell";
import { DashboardCard } from "@/components/ui/DashboardCard";
import { EmptyState } from "@/components/ui/EmptyState";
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
    <AppShell
      title="Tariff & Billing"
      greeting="Decimal Billing Engine · Safe Revisions"
    >
      <div className="p-4 grid grid-cols-1 md:grid-cols-12 gap-4">
        <DashboardCard title="Create Tariff" colSpan="md:col-span-6">
          <form onSubmit={handleCreateTariff} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}>
                  Name
                </label>
                <input
                  required
                  value={tariffName}
                  onChange={(e) => setTariffName(e.target.value)}
                  placeholder="Standard 2026"
                  className="h-8 w-full px-2.5"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}>
                  Rate ($/kWh)
                </label>
                <input
                  required
                  type="number"
                  step="0.0001"
                  min="0"
                  value={ratePerKwh}
                  onChange={(e) => setRatePerKwh(e.target.value)}
                  className="h-8 w-full px-2.5 font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}>
                  Fixed ($)
                </label>
                <input
                  required
                  type="number"
                  step="0.01"
                  min="0"
                  value={fixedCharge}
                  onChange={(e) => setFixedCharge(e.target.value)}
                  className="h-8 w-full px-2.5 font-mono"
                />
              </div>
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
              Add Tariff
            </button>
          </form>
        </DashboardCard>

        <DashboardCard title="Generate / Recalculate Bill" colSpan="md:col-span-6">
          <form onSubmit={handleGenerateBill} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}>
                  Customer
                </label>
                <select
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  className="h-8 w-full px-2.5"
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
                <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}>
                  Tariff
                </label>
                <select
                  value={selectedTariffId}
                  onChange={(e) => setSelectedTariffId(e.target.value)}
                  className="h-8 w-full px-2.5"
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
                <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}>
                  Period Start
                </label>
                <input
                  type="date"
                  value={periodStart}
                  onChange={(e) => setPeriodStart(e.target.value)}
                  className="h-8 w-full px-2.5 font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}>
                  Period End
                </label>
                <input
                  type="date"
                  value={periodEnd}
                  onChange={(e) => setPeriodEnd(e.target.value)}
                  className="h-8 w-full px-2.5 font-mono"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={!selectedCustomerId || !selectedTariffId}
              className="h-8 rounded-lg px-3.5 text-xs font-bold transition-opacity hover:opacity-85 disabled:opacity-40"
              style={{
                background: "var(--text)",
                color: "var(--bg)",
                fontFamily: "var(--font-syne)",
              }}
            >
              Generate Bill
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
          title="Customer Bills"
          subtitle={`${bills.length} revision(s)`}
          colSpan="md:col-span-12"
          noPadding
        >
          {loading ? (
            <p className="p-4 text-[12px] font-mono" style={{ color: "var(--text-3)" }}>
              Loading billing data...
            </p>
          ) : bills.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon={<Receipt className="w-5 h-5" />}
                title="No bills for selected customer"
                description="Create a tariff and click Generate Bill to compute charges from validated meter readings."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="orbit-table w-full text-left">
                <thead>
                  <tr>
                    <th>Period</th>
                    <th>Tariff</th>
                    <th>Consumption (kWh)</th>
                    <th>Energy ($)</th>
                    <th>Fixed ($)</th>
                    <th>Total ($)</th>
                    <th>Rev</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {bills.map((b) => (
                    <tr key={b.id}>
                      <td className="font-mono">
                        {b.billing_period_start} → {b.billing_period_end}
                      </td>
                      <td style={{ color: "var(--text)" }}>{b.tariff_name}</td>
                      <td className="font-mono">{b.total_consumption_kwh}</td>
                      <td className="font-mono">{b.energy_charge}</td>
                      <td className="font-mono">{b.fixed_charge}</td>
                      <td className="font-mono font-semibold" style={{ color: "var(--success)" }}>
                        {b.total_amount}
                      </td>
                      <td className="font-mono">v{b.revision_number}</td>
                      <td>
                        <StatusBadge status={b.status} />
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
