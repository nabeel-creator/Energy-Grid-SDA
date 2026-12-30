"use client";

import type { ReactNode } from "react";

interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon?: ReactNode;
  accent?: "default" | "success" | "warning" | "danger";
}

const ACCENT_COLOR: Record<NonNullable<StatCardProps["accent"]>, string> = {
  default: "var(--text)",
  success: "var(--success)",
  warning: "var(--warning)",
  danger: "var(--danger)",
};

export function StatCard({
  label,
  value,
  hint,
  icon,
  accent = "default",
}: StatCardProps) {
  return (
    <div
      className="flex flex-col justify-between rounded-xl p-3.5 transition-colors hover:bg-[var(--bg-2)]"
      style={{
        background: "var(--bg-1)",
        border: "1px solid var(--border-2)",
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <p
          className="text-[10px] font-semibold uppercase tracking-[0.08em] truncate"
          style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}
        >
          {label}
        </p>
        {icon ? (
          <span
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md"
            style={{
              background: "var(--bg-2)",
              border: "1px solid var(--border)",
              color: ACCENT_COLOR[accent],
            }}
          >
            {icon}
          </span>
        ) : null}
      </div>
      <p
        className="mt-2 font-mono text-2xl font-semibold tabular-nums leading-none"
        style={{ color: ACCENT_COLOR[accent] }}
      >
        {value}
      </p>
      {hint ? (
        <p className="mt-1.5 text-[11px] truncate" style={{ color: "var(--text-3)" }}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}
