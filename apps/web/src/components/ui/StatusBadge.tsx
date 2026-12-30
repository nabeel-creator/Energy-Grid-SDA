interface StatusBadgeProps {
  status: string;
}

type Tone = "success" | "warning" | "danger" | "neutral";

const TONE_MAP: Record<string, Tone> = {
  active: "success",
  healthy: "success",
  executed: "success",
  approved: "success",
  resolved: "success",
  issued: "success",
  paid: "success",
  completed: "success",
  maintenance: "warning",
  degraded: "warning",
  scheduled: "warning",
  draft: "warning",
  confirmed: "warning",
  restoration_planned: "warning",
  allocated: "warning",
  unhealthy: "danger",
  rejected: "danger",
  infeasible: "danger",
  cancelled: "danger",
  superseded: "neutral",
  inactive: "neutral",
  unknown: "neutral",
  detected: "danger",
};

const TONE_COLOR: Record<Tone, string> = {
  success: "var(--success)",
  warning: "var(--warning)",
  danger: "var(--danger)",
  neutral: "var(--text-2)",
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const normalized = status.toLowerCase();
  const tone = TONE_MAP[normalized] ?? "neutral";
  const color = TONE_COLOR[tone];

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.06em] whitespace-nowrap"
      style={{
        fontFamily: "var(--font-syne)",
        background: "var(--bg-2)",
        border: "1px solid var(--border)",
        color,
      }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full shrink-0"
        style={{ background: color }}
      />
      {status.replaceAll("_", " ")}
    </span>
  );
}
