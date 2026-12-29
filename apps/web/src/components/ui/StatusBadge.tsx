interface StatusBadgeProps {
  status: string;
}

const STYLES: Record<string, string> = {
  active: "bg-emerald-950 text-emerald-300 border-emerald-800",
  healthy: "bg-emerald-950 text-emerald-300 border-emerald-800",
  maintenance: "bg-amber-950 text-amber-300 border-amber-800",
  degraded: "bg-amber-950 text-amber-300 border-amber-800",
  inactive: "bg-slate-800 text-slate-300 border-slate-700",
  unhealthy: "bg-rose-950 text-rose-300 border-rose-800",
  unknown: "bg-slate-800 text-slate-300 border-slate-700",
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const normalized = status.toLowerCase();
  const cls = STYLES[normalized] ?? "bg-slate-800 text-slate-300 border-slate-700";

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${cls}`}
    >
      {status}
    </span>
  );
}
