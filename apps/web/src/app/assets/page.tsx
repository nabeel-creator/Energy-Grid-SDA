"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

import { AppShell } from "@/components/layout/AppShell";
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

  // Simple create/edit form state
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

  return (
    <AppShell title="Grid Assets">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {(["substations", "feeders", "transformers", "customers"] as AssetTab[]).map(
              (t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setTab(t);
                    setFormOpen(false);
                  }}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold capitalize ${
                    tab === t
                      ? "bg-emerald-600 text-white"
                      : "border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800"
                  }`}
                >
                  {t}
                </button>
              ),
            )}
          </div>

          <button
            type="button"
            onClick={openCreateForm}
            className="rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
          >
            + Add {tab.slice(0, -1)}
          </button>
        </div>

        <div className="flex flex-wrap gap-3">
          <input
            type="search"
            placeholder="Search by code or name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-64 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white focus:border-emerald-500 focus:outline-none"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white focus:border-emerald-500 focus:outline-none"
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="maintenance">Maintenance</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        {error ? (
          <div className="rounded-lg border border-rose-800 bg-rose-950/40 p-3 text-xs text-rose-300">
            {error}
          </div>
        ) : null}

        {formOpen ? (
          <form
            onSubmit={handleSubmit}
            className="grid gap-3 rounded-lg border border-slate-800 bg-slate-900/70 p-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            <div>
              <label className="block text-xs text-slate-400">
                {tab === "customers" ? "Customer Number" : "Code"}
              </label>
              <input
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400">
                {tab === "customers" ? "Display Name" : "Name"}
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
              />
            </div>

            {tab === "substations" ? (
              <div>
                <label className="block text-xs text-slate-400">Region</label>
                <input
                  required
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs text-slate-400">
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
                  className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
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
                <label className="block text-xs text-slate-400">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as CustomerCategory)}
                  className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                >
                  <option value="residential">Residential</option>
                  <option value="commercial">Commercial</option>
                  <option value="industrial">Industrial</option>
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-xs text-slate-400">
                  {tab === "transformers" ? "Rated Capacity (kVA)" : "Capacity (MW)"}
                </label>
                <input
                  required
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={capacity}
                  onChange={(e) => setCapacity(e.target.value)}
                  className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                />
              </div>
            )}

            <div>
              <label className="block text-xs text-slate-400">Status</label>
              <select
                value={assetStatus}
                onChange={(e) => setAssetStatus(e.target.value as AssetStatus)}
                className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
              >
                <option value="active">Active</option>
                <option value="maintenance">Maintenance</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            <div className="flex items-end gap-2">
              <button
                type="submit"
                className="rounded bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                {editingId ? "Update" : "Create"}
              </button>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : null}

        {loading ? (
          <p className="text-sm text-slate-400">Loading {tab}...</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-900/60">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="px-4 py-2.5">Code / ID</th>
                  <th className="px-4 py-2.5">Name</th>
                  <th className="px-4 py-2.5">
                    {tab === "substations"
                      ? "Region"
                      : tab === "customers"
                        ? "Transformer"
                        : "Parent"}
                  </th>
                  <th className="px-4 py-2.5">
                    {tab === "customers"
                      ? "Category"
                      : tab === "transformers"
                        ? "Rated kVA"
                        : "Capacity MW"}
                  </th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {tab === "substations" &&
                  substations.map((s) => (
                    <tr key={s.id}>
                      <td className="px-4 py-2.5 font-mono text-slate-200">{s.code}</td>
                      <td className="px-4 py-2.5 text-slate-200">{s.name}</td>
                      <td className="px-4 py-2.5 text-slate-300">{s.region}</td>
                      <td className="px-4 py-2.5 font-mono text-slate-300">{s.capacity_mw}</td>
                      <td className="px-4 py-2.5">
                        <StatusBadge status={s.status} />
                      </td>
                      <td className="px-4 py-2.5">
                        <button
                          type="button"
                          onClick={() => openEdit(s)}
                          className="text-emerald-400 hover:underline"
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                {tab === "feeders" &&
                  feeders.map((f) => (
                    <tr key={f.id}>
                      <td className="px-4 py-2.5 font-mono text-slate-200">{f.code}</td>
                      <td className="px-4 py-2.5 text-slate-200">{f.name}</td>
                      <td className="px-4 py-2.5 font-mono text-slate-300">{f.substation_code}</td>
                      <td className="px-4 py-2.5 font-mono text-slate-300">{f.capacity_mw}</td>
                      <td className="px-4 py-2.5">
                        <StatusBadge status={f.status} />
                      </td>
                      <td className="px-4 py-2.5">
                        <button
                          type="button"
                          onClick={() => openEdit(f)}
                          className="text-emerald-400 hover:underline"
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                {tab === "transformers" &&
                  transformers.map((t) => (
                    <tr key={t.id}>
                      <td className="px-4 py-2.5 font-mono text-slate-200">{t.code}</td>
                      <td className="px-4 py-2.5 text-slate-200">{t.name}</td>
                      <td className="px-4 py-2.5 font-mono text-slate-300">{t.feeder_code}</td>
                      <td className="px-4 py-2.5 font-mono text-slate-300">
                        {t.rated_capacity_kva}
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusBadge status={t.status} />
                      </td>
                      <td className="px-4 py-2.5">
                        <button
                          type="button"
                          onClick={() => openEdit(t)}
                          className="text-emerald-400 hover:underline"
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                {tab === "customers" &&
                  customers.map((c) => (
                    <tr key={c.id}>
                      <td className="px-4 py-2.5 font-mono text-slate-200">
                        {c.customer_number}
                      </td>
                      <td className="px-4 py-2.5 text-slate-200">{c.display_name}</td>
                      <td className="px-4 py-2.5 font-mono text-slate-300">
                        {c.transformer_code}
                      </td>
                      <td className="px-4 py-2.5 capitalize text-slate-300">
                        {c.customer_category}
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusBadge status={c.status} />
                      </td>
                      <td className="px-4 py-2.5">
                        <button
                          type="button"
                          onClick={() => openEdit(c)}
                          className="text-emerald-400 hover:underline"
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
      </div>
    </AppShell>
  );
}
