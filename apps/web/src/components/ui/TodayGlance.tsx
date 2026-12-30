"use client";

import { useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDownIcon } from "@heroicons/react/24/outline";

export interface GlancePillItem {
  icon: ReactNode;
  label: string;
  value: string | number;
  accent?: "success" | "warning" | "danger";
}

const ACCENT_VAR: Record<string, string> = {
  success: "var(--success)",
  warning: "var(--warning)",
  danger: "var(--danger)",
};

export function TodayGlance({
  label = "Grid",
  pills,
}: {
  label?: string;
  pills: GlancePillItem[];
}) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div
      className="px-4 md:px-6 py-2 flex items-center gap-2.5 overflow-x-auto flex-nowrap shrink-0"
      style={{ borderBottom: "1px solid var(--border)" }}
    >
      <button
        type="button"
        onClick={() => setCollapsed((v) => !v)}
        aria-label={collapsed ? "Expand summary strip" : "Collapse summary strip"}
        className="flex items-center justify-center w-5 h-5 rounded-full transition-colors hover:bg-[var(--bg-2)] shrink-0"
        style={{ color: "var(--text-3)" }}
      >
        <ChevronDownIcon
          className="w-3.5 h-3.5 transition-transform duration-200"
          style={{ transform: collapsed ? "rotate(180deg)" : "none" }}
        />
      </button>

      <span
        className="text-[11px] font-bold uppercase tracking-widest shrink-0"
        style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}
      >
        {label}
      </span>

      <AnimatePresence initial={false}>
        {!collapsed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="flex items-center gap-2.5 min-w-0"
          >
            <span
              className="w-px h-4 shrink-0"
              style={{ background: "var(--border-2)" }}
            />
            {pills.map((pill) => {
              const color = pill.accent ? ACCENT_VAR[pill.accent] : "var(--text-2)";
              return (
                <div
                  key={pill.label}
                  className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-medium shrink-0"
                  style={{
                    background: "var(--bg-2)",
                    border: "1px solid var(--border)",
                    color,
                  }}
                >
                  {pill.icon}
                  <span style={{ color: "var(--text-2)" }}>{pill.label}</span>
                  <span
                    className="font-mono font-semibold tabular-nums"
                    style={{ color: pill.accent ? color : "var(--text)" }}
                  >
                    {pill.value}
                  </span>
                </div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
