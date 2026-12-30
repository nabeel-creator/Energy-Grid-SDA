"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Server } from "lucide-react";

import { AppShell } from "@/components/layout/AppShell";
import { DashboardCard } from "@/components/ui/DashboardCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  createCustomer,
  createFeeder,
  createSubstation,
  createTransformer,
  listCustomers,
  listFeeders,
  listSubstations,
  listTransformers,
  updateCustomer,
  updateFeeder,
  updateSubstation,
  updateTransformer,
} from "@/services/grid";
import type {
  AssetStatus,
  Customer,
  CustomerCategory,
  Feeder,
  Substation,
  Transformer,
} from "@/types/api";

type AssetTab = "substations" | "feeders" | "transformers" | "customers";

export default function GridAssetsPage() {
  const [tab, setTab] = useState<AssetTab>("substations");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [substations, setSubstations] = useState<Substation[]>([]);
  const [feeders, setFeeders] = useState<Feeder[]>([]);
  const [transformers, setTransformers] = useState<Transformer[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [region, setRegion] = useState("North");
  const [capacity, setCapacity] = useState("50.00");
  const [parentId, setParentId] = useState<string>("");
  const [category, setCategory] = useState<CustomerCategory>("residential");
  const [assetStatus, setAssetStatus] = useState<AssetStatus>("active");

  const loadAssets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        search: search || undefined,
        status: statusFilter || undefined,
      };
      const [subRes, fdrRes, trfRes, custRes] = await Promise.all([
        listSubstations(params),
        listFeeders(params),
        listTransformers(params),
        listCustomers(params),
      ]);
      setSubstations(subRes.results);
      setFeeders(fdrRes.results);
      setTransformers(trfRes.results);
      setCustomers(custRes.results);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load grid assets.");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    loadAssets();
  }, [loadAssets]);

  function openCreateForm() {
    setEditingId(null);
    setCode("");
    setName("");
    setRegion("North");
    setCapacity("50.00");
    setParentId("");
    setCategory("residential");
    setAssetStatus("active");
    setFormOpen(true);
  }

  function openEdit(item: Substation | Feeder | Transformer | Customer) {
    setEditingId(item.id);
    setAssetStatus(item.status);
    if (tab === "substations") {
      const s = item as Substation;
      setCode(s.code);
      setName(s.name);
      setRegion(s.region);
      setCapacity(s.capacity_mw);
    } else if (tab === "feeders") {
      const f = item as Feeder;
      setCode(f.code);
      setName(f.name);
      setParentId(String(f.substation));
      setCapacity(f.capacity_mw);
    } else if (tab === "transformers") {
      const t = item as Transformer;
      setCode(t.code);
      setName(t.name);
      setParentId(String(t.feeder));
      setCapacity(t.rated_capacity_kva);
    } else {
      const c = item as Customer;
      setCode(c.customer_number);
      setName(c.display_name);
      setParentId(String(c.transformer));
      setCategory(c.customer_category);
    }
    setFormOpen(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      if (tab === "substations") {
        const payload = { code, name, region, capacity_mw: capacity, status: assetStatus };
        if (editingId) await updateSubstation(editingId, payload);
        else await createSubstation(payload);
      } else if (tab === "feeders") {
        const payload = {
          code,
          name,
          substation: Number(parentId),
          capacity_mw: capacity,
          status: assetStatus,
        };
        if (editingId) await updateFeeder(editingId, payload);
        else await createFeeder(payload);
      } else if (tab === "transformers") {
        const payload = {
          code,
          name,
          feeder: Number(parentId),
          rated_capacity_kva: capacity,
          status: assetStatus,
        };
        if (editingId) await updateTransformer(editingId, payload);
        else await createTransformer(payload);
      } else {
        const payload = {
          customer_number: code,
          display_name: name,
          transformer: Number(parentId),
          customer_category: category,
          status: assetStatus,
        };
        if (editingId) await updateCustomer(editingId, payload);
        else await createCustomer(payload);
      }
      setFormOpen(false);
      await loadAssets();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save asset.");
    }
  }

  const counts: Record<AssetTab, number> = {
    substations: substations.length,
    feeders: feeders.length,
    transformers: transformers.length,
    customers: customers.length,
  };

  return (
    <AppShell
      title="Grid Assets"
      greeting="Distribution Registry · 5-Tier Hierarchy"
      headerActionLabel={`Add ${tab.slice(0, -1)}`}
      onHeaderAction={openCreateForm}
    >
      <div className="p-4 space-y-4">
        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(["substations", "feeders", "transformers", "customers"] as AssetTab[]).map(
              (t) => {
                const active = tab === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setTab(t);
                      setFormOpen(false);
                    }}
                    className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider transition-colors"
                    style={{
                      fontFamily: "var(--font-syne)",
                      background: active ? "var(--text)" : "var(--bg-1)",
                      color: active ? "var(--bg)" : "var(--text-2)",
                      border: `1px solid ${active ? "var(--text)" : "var(--border)"}`,
                    }}
                  >
                    {t}
                    <span className="font-mono text-[10px] opacity-75">{counts[t]}</span>
                  </button>
                );
              },
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <input
              type="search"
              placeholder="Search code or name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-8 w-56 px-3 text-[12px]"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-8 px-2.5 text-[12px]"
            >
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="maintenance">Maintenance</option>
              <option value="inactive">Inactive</option>
            </select>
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

        {formOpen ? (
          <DashboardCard
            title={editingId ? `Edit ${tab.slice(0, -1)}` : `New ${tab.slice(0, -1)}`}
            colSpan="md:col-span-12"
          >
            <form
              onSubmit={handleSubmit}
              className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
            >
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}>
                  {tab === "customers" ? "Customer Number" : "Code"}
                </label>
                <input
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="w-full h-8 px-2.5"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}>
                  {tab === "customers" ? "Display Name" : "Name"}
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-8 px-2.5"
                />
              </div>

              {tab === "substations" ? (
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}>
                    Region
                  </label>
                  <input
                    required
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    className="w-full h-8 px-2.5"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}>
                    {tab === "feeders"
                      ? "Substation"
                      : tab === "transformers"
                        ? "Feeder"
                        : "Transformer"}
                  </label>
                  <select
                    required
                    value={parentId}
                    onChange={(e) => setParentId(e.target.value)}
                    className="w-full h-8 px-2.5"
                  >
                    <option value="">Select parent...</option>
                    {tab === "feeders" &&
                      substations.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.code} - {s.name}
                        </option>
                      ))}
                    {tab === "transformers" &&
                      feeders.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.code} - {f.name}
                        </option>
                      ))}
                    {tab === "customers" &&
                      transformers.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.code} - {t.name}
                        </option>
                      ))}
                  </select>
                </div>
              )}

              {tab === "customers" ? (
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}>
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as CustomerCategory)}
                    className="w-full h-8 px-2.5"
                  >
                    <option value="residential">Residential</option>
                    <option value="commercial">Commercial</option>
                    <option value="industrial">Industrial</option>
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}>
                    {tab === "transformers" ? "Rated Capacity (kVA)" : "Capacity (MW)"}
                  </label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={capacity}
                    onChange={(e) => setCapacity(e.target.value)}
                    className="w-full h-8 px-2.5 font-mono"
                  />
                </div>
              )}

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}>
                  Status
                </label>
                <select
                  value={assetStatus}
                  onChange={(e) => setAssetStatus(e.target.value as AssetStatus)}
                  className="w-full h-8 px-2.5"
                >
                  <option value="active">Active</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>

              <div className="flex items-end gap-2">
                <button
                  type="submit"
                  className="h-8 rounded-lg px-4 text-xs font-bold transition-opacity hover:opacity-85"
                  style={{
                    background: "var(--text)",
                    color: "var(--bg)",
                    fontFamily: "var(--font-syne)",
                  }}
                >
                  {editingId ? "Update" : "Create"}
                </button>
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="h-8 rounded-lg px-3 text-xs font-medium hover:bg-[var(--bg-3)]"
                  style={{ border: "1px solid var(--border-2)", color: "var(--text-2)" }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </DashboardCard>
        ) : null}

        <DashboardCard
          title={tab.charAt(0).toUpperCase() + tab.slice(1)}
          subtitle={`${counts[tab]} record(s)`}
          colSpan="md:col-span-12"
          noPadding
        >
          {loading ? (
            <p className="p-4 text-[12px] font-mono" style={{ color: "var(--text-3)" }}>
              Loading {tab}...
            </p>
          ) : counts[tab] === 0 ? (
            <div className="p-4">
              <EmptyState
                icon={<Server className="w-5 h-5" />}
                title={`No ${tab} found`}
                description="Adjust your search/filter criteria or create a new grid asset."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="orbit-table w-full text-left">
                <thead>
                  <tr>
                    <th>Code / ID</th>
                    <th>Name</th>
                    <th>
                      {tab === "substations"
                        ? "Region"
                        : tab === "customers"
                          ? "Transformer"
                          : "Parent"}
                    </th>
                    <th>
                      {tab === "customers"
                        ? "Category"
                        : tab === "transformers"
                          ? "Rated kVA"
                          : "Capacity MW"}
                    </th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {tab === "substations" &&
                    substations.map((s) => (
                      <tr key={s.id}>
                        <td className="font-mono font-medium" style={{ color: "var(--text)" }}>{s.code}</td>
                        <td style={{ color: "var(--text)" }}>{s.name}</td>
                        <td>{s.region}</td>
                        <td className="font-mono">{s.capacity_mw}</td>
                        <td><StatusBadge status={s.status} /></td>
                        <td>
                          <button
                            type="button"
                            onClick={() => openEdit(s)}
                            className="text-[11px] font-semibold underline-offset-2 hover:underline"
                            style={{ color: "var(--text)" }}
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    ))}
                  {tab === "feeders" &&
                    feeders.map((f) => (
                      <tr key={f.id}>
                        <td className="font-mono font-medium" style={{ color: "var(--text)" }}>{f.code}</td>
                        <td style={{ color: "var(--text)" }}>{f.name}</td>
                        <td className="font-mono">{f.substation_code}</td>
                        <td className="font-mono">{f.capacity_mw}</td>
                        <td><StatusBadge status={f.status} /></td>
                        <td>
                          <button
                            type="button"
                            onClick={() => openEdit(f)}
                            className="text-[11px] font-semibold underline-offset-2 hover:underline"
                            style={{ color: "var(--text)" }}
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    ))}
                  {tab === "transformers" &&
                    transformers.map((t) => (
                      <tr key={t.id}>
                        <td className="font-mono font-medium" style={{ color: "var(--text)" }}>{t.code}</td>
                        <td style={{ color: "var(--text)" }}>{t.name}</td>
                        <td className="font-mono">{t.feeder_code}</td>
                        <td className="font-mono">{t.rated_capacity_kva}</td>
                        <td><StatusBadge status={t.status} /></td>
                        <td>
                          <button
                            type="button"
                            onClick={() => openEdit(t)}
                            className="text-[11px] font-semibold underline-offset-2 hover:underline"
                            style={{ color: "var(--text)" }}
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    ))}
                  {tab === "customers" &&
                    customers.map((c) => (
                      <tr key={c.id}>
                        <td className="font-mono font-medium" style={{ color: "var(--text)" }}>{c.customer_number}</td>
                        <td style={{ color: "var(--text)" }}>{c.display_name}</td>
                        <td className="font-mono">{c.transformer_code}</td>
                        <td className="capitalize">{c.customer_category}</td>
                        <td><StatusBadge status={c.status} /></td>
                        <td>
                          <button
                            type="button"
                            onClick={() => openEdit(c)}
                            className="text-[11px] font-semibold underline-offset-2 hover:underline"
                            style={{ color: "var(--text)" }}
                          >
                            Edit
                          </button>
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
