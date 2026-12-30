"use client";

import { useEffect, useMemo, useState } from "react";
import { GitBranch, Layers, Share2 } from "lucide-react";

import { AppShell } from "@/components/layout/AppShell";
import { DashboardCard } from "@/components/ui/DashboardCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TodayGlance } from "@/components/ui/TodayGlance";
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
      return {
        substations: [] as TopologyNode[],
        childrenMap: new Map<string, TopologyNode[]>(),
      };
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
    <AppShell
      title="Grid Topology"
      greeting="NetworkX Graph · Substation → Feeder → Transformer → Customer"
    >
      {topology ? (
        <TodayGlance
          label="Graph"
          pills={[
            { icon: <Layers size={12} />, label: "nodes", value: topology.nodes.length },
            { icon: <Share2 size={12} />, label: "edges", value: topology.edges.length },
            { icon: <GitBranch size={12} />, label: "substations", value: substations.length, accent: "success" },
          ]}
        />
      ) : null}

      <div className="p-4">
        {loading ? (
          <p className="text-[12px] font-mono" style={{ color: "var(--text-3)" }}>
            Loading NetworkX grid topology...
          </p>
        ) : error ? (
          <div
            className="rounded-xl p-4 text-[12px]"
            style={{
              background: "rgba(239, 68, 68, 0.08)",
              border: "1px solid var(--danger)",
              color: "var(--danger)",
            }}
          >
            {error}
          </div>
        ) : !topology || substations.length === 0 ? (
          <EmptyState
            icon={<GitBranch className="w-5 h-5" />}
            title="No topology nodes found"
            description="Run seed_demo_data or create substations, feeders, transformers, and customers to build the NetworkX distribution graph."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            {substations.map((sub) => {
              const feeders = childrenMap.get(sub.id) ?? [];
              return (
                <DashboardCard
                  key={sub.id}
                  title={sub.label}
                  subtitle={sub.code}
                  colSpan="md:col-span-6"
                  headerRight={sub.status ? <StatusBadge status={sub.status} /> : null}
                >
                  <div
                    className="space-y-3 pl-3"
                    style={{ borderLeft: "1px solid var(--border-2)" }}
                  >
                    {feeders.map((fdr) => {
                      const transformers = childrenMap.get(fdr.id) ?? [];
                      return (
                        <div key={fdr.id} className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider shrink-0"
                                style={{
                                  background: "var(--bg-3)",
                                  border: "1px solid var(--border)",
                                  color: "var(--text-2)",
                                  fontFamily: "var(--font-syne)",
                                }}
                              >
                                Feeder
                              </span>
                              <span
                                className="text-[12px] font-semibold truncate"
                                style={{ color: "var(--text)" }}
                              >
                                {fdr.label}
                              </span>
                              <span
                                className="font-mono text-[10px] shrink-0"
                                style={{ color: "var(--text-3)" }}
                              >
                                {fdr.code}
                              </span>
                            </div>
                            {fdr.status ? <StatusBadge status={fdr.status} /> : null}
                          </div>

                          <div className="grid gap-2 pl-3 sm:grid-cols-2">
                            {transformers.map((trf) => {
                              const customers = childrenMap.get(trf.id) ?? [];
                              return (
                                <div
                                  key={trf.id}
                                  className="rounded-lg p-2.5"
                                  style={{
                                    background: "var(--bg-2)",
                                    border: "1px solid var(--border)",
                                  }}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span
                                      className="text-[11px] font-semibold truncate"
                                      style={{ color: "var(--text)" }}
                                    >
                                      {trf.label}
                                    </span>
                                    <span
                                      className="font-mono text-[10px] shrink-0"
                                      style={{ color: "var(--text-3)" }}
                                    >
                                      {customers.length}c
                                    </span>
                                  </div>
                                  <ul className="mt-1.5 space-y-0.5">
                                    {customers.map((cust) => (
                                      <li
                                        key={cust.id}
                                        className="font-mono text-[10px] truncate"
                                        style={{ color: "var(--text-3)" }}
                                      >
                                        • {cust.code} — {cust.label}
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
                </DashboardCard>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
