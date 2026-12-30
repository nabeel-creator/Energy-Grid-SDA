"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowsPointingOutIcon } from "@heroicons/react/24/outline";

interface DashboardCardProps {
  title: string;
  subtitle?: string;
  colSpan?: string;
  height?: string;
  expandHref?: string;
  onExpand?: () => void;
  headerRight?: ReactNode;
  noPadding?: boolean;
  children: ReactNode;
}

export function DashboardCard({
  title,
  subtitle,
  colSpan = "md:col-span-4",
  height = "",
  expandHref,
  onExpand,
  headerRight,
  noPadding = false,
  children,
}: DashboardCardProps) {
  return (
    <section
      className={`col-span-1 ${colSpan} ${height} flex flex-col rounded-xl overflow-hidden`}
      style={{
        background: "var(--bg-1)",
        border: "1px solid var(--border-2)",
      }}
    >
      <div
        className="flex items-center justify-between gap-2 px-3.5 py-2 shrink-0"
        style={{ borderBottom: "1px solid var(--border)" }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <h2
            className="text-[12px] font-semibold tracking-wide truncate"
            style={{ color: "var(--text)", fontFamily: "var(--font-syne)" }}
          >
            {title}
          </h2>
          {subtitle ? (
            <span
              className="text-[11px] truncate hidden sm:inline"
              style={{ color: "var(--text-3)" }}
            >
              {subtitle}
            </span>
          ) : null}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {headerRight}
          {expandHref ? (
            <Link
              href={expandHref}
              title={`Open ${title}`}
              className="w-6 h-6 flex items-center justify-center rounded-md transition-colors hover:bg-[var(--bg-3)]"
              style={{ color: "var(--text-3)" }}
            >
              <ArrowsPointingOutIcon className="w-3.5 h-3.5" />
            </Link>
          ) : onExpand ? (
            <button
              type="button"
              onClick={onExpand}
              title={`Expand ${title}`}
              className="w-6 h-6 flex items-center justify-center rounded-md transition-colors hover:bg-[var(--bg-3)]"
              style={{ color: "var(--text-3)" }}
            >
              <ArrowsPointingOutIcon className="w-3.5 h-3.5" />
            </button>
          ) : null}
        </div>
      </div>
      <div className={`flex-1 overflow-auto min-h-0 ${noPadding ? "" : "p-3.5"}`}>
        {children}
      </div>
    </section>
  );
}
