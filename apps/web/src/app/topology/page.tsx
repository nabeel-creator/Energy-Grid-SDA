"use client";

import { useEffect, useMemo, useState } from "react";

import { AppShell } from "@/components/layout/AppShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { fetchGridTopology } from "@/services/grid";
import type { GridTopology, TopologyNode } from "@/types/api";

export default function GridTopologyPage() {
  const [topology, setTopology] = useState<GridTopology | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchGridTopology()
      .then((data) => {
        setTopology(data);
        setError(null);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load topology.");
      })
      .finally(() => setLoading(false));
  }, []);

  const { substations, childrenMap } = useMemo(() => {
    if (!topology) {
      return { substations: [] as TopologyNode[], childrenMap: new Map<string, TopologyNode[]>() };
    }
    const nodeById = new Map<string, TopologyNode>();
    for (const node of topology.nodes) {
      nodeById.set(node.id, node);
    }
    const children = new Map<string, TopologyNode[]>();
    const rank: Record<string, number> = {
      substation: 0,
      feeder: 1,
      transformer: 2,
      customer: 3,
    };

    for (const edge of topology.edges) {
      const src = nodeById.get(edge.source);
      const tgt = nodeById.get(edge.target);
      if (!src || !tgt) continue;
      const [parent, child] =
        (rank[src.type] ?? 99) <= (rank[tgt.type] ?? 99) ? [src, tgt] : [tgt, src];
      const existing = children.get(parent.id) ?? [];
      existing.push(child);
      children.set(parent.id, existing);
    }

    return {
      substations: topology.nodes.filter((n) => n.type === "substation"),
      childrenMap: children,
    };
  }, [topology]);

  return (
    <AppShell title="Grid Topology">
      {loading ? (
        <p className="text-sm text-slate-400">Loading NetworkX grid topology...</p>
      ) : error ? (
        <div className="rounded-lg border border-rose-800 bg-rose-950/40 p-4 text-sm text-rose-300">
          {error}
        </div>
      ) : topology ? (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-4 text-xs text-slate-400">
            <span>
              Total Nodes: <strong className="text-white">{topology.nodes.length}</strong>
            </span>
            <span>
              Total Edges: <strong className="text-white">{topology.edges.length}</strong>
            </span>
            <span>Hierarchy: Substation → Feeder → Transformer → Customer</span>
          </div>

          {substations.length === 0 ? (
            <p className="text-sm text-slate-400">
              No grid topology nodes found. Seed demo data or create assets first.
            </p>
          ) : (
            <div className="space-y-4">
              {substations.map((sub) => {
                const feeders = childrenMap.get(sub.id) ?? [];
                return (
                  <div
                    key={sub.id}
                    className="rounded-lg border border-slate-800 bg-slate-900/60 p-4"
                  >
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <div>
                        <span className="text-xs font-semibold uppercase text-emerald-400">
                          Substation
                        </span>
                        <h2 className="text-sm font-bold text-white">
                          {sub.label}{" "}
                          <span className="font-mono text-xs text-slate-400">({sub.code})</span>
                        </h2>
                      </div>
                      {sub.status ? <StatusBadge status={sub.status} /> : null}
                    </div>

                    <div className="mt-3 space-y-3 pl-4 border-l border-slate-700">
                      {feeders.map((fdr) => {
                        const transformers = childrenMap.get(fdr.id) ?? [];
                        return (
                          <div key={fdr.id} className="space-y-2">
                            <div className="flex items-center gap-2 text-xs">
                              <span className="rounded bg-sky-950 px-1.5 py-0.5 text-sky-300">
                                Feeder
                              </span>
                              <span className="font-medium text-slate-200">{fdr.label}</span>
                              <span className="font-mono text-slate-400">({fdr.code})</span>
                            </div>

                            <div className="grid gap-2 pl-4 sm:grid-cols-2">
                              {transformers.map((trf) => {
                                const customers = childrenMap.get(trf.id) ?? [];
                                return (
                                  <div
                                    key={trf.id}
                                    className="rounded border border-slate-800 bg-slate-950/60 p-3"
                                  >
                                    <div className="flex items-center justify-between text-xs">
                                      <span className="font-semibold text-amber-300">
                                        {trf.label}
                                      </span>
                                      <span className="font-mono text-slate-400">
                                        {customers.length} customer(s)
                                      </span>
                                    </div>
                                    <ul className="mt-2 space-y-1 text-xs text-slate-400">
                                      {customers.map((cust) => (
                                        <li key={cust.id} className="truncate">
                                          • {cust.label} ({cust.code})
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : null}
    </AppShell>
  );
}
