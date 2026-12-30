"use client";

import type { ReactNode } from "react";
import { PlusIcon } from "@heroicons/react/24/outline";

interface DashboardHeaderProps {
  title: string;
  greeting?: string;
  actionLabel?: string;
  actionIcon?: ReactNode;
  onAction?: () => void;
  actionDisabled?: boolean;
  rightSlot?: ReactNode;
}

export function DashboardHeader({
  title,
  greeting = "National Energy Grid · Simulated",
  actionLabel,
  actionIcon,
  onAction,
  actionDisabled,
  rightSlot,
}: DashboardHeaderProps) {
  return (
    <div
      className="flex items-center justify-between px-4 md:px-6 py-3.5 gap-4 flex-wrap shrink-0"
      style={{ borderBottom: "1px solid var(--border)" }}
    >
      <div className="flex flex-col gap-0.5 min-w-0">
        <span
          className="text-[11px] font-medium tracking-widest uppercase truncate"
          style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}
        >
          {greeting}
        </span>
        <h1
          className="text-xl font-semibold leading-tight truncate"
          style={{ fontFamily: "var(--font-syne)", color: "var(--text)" }}
        >
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-2 shrink-0 flex-wrap">
        {rightSlot}
        {actionLabel && onAction ? (
          <button
            type="button"
            disabled={actionDisabled}
            onClick={onAction}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold tracking-wide transition-opacity hover:opacity-85 active:scale-95 disabled:opacity-40"
            style={{
              backgroundColor: "var(--text)",
              color: "var(--bg)",
              fontFamily: "var(--font-syne)",
            }}
          >
            {actionIcon ?? <PlusIcon className="w-4 h-4" strokeWidth={2.5} />}
            {actionLabel}
          </button>
        ) : null}
      </div>
    </div>
  );
}
