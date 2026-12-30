"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRightOnRectangleIcon, XMarkIcon } from "@heroicons/react/24/outline";

import { ALL_NAV_ITEMS } from "@/components/layout/nav-config";
import type { UserProfile } from "@/types/api";

export function MobileMenu({
  open,
  onClose,
  user,
  onLogout,
}: {
  open: boolean;
  onClose: () => void;
  user: UserProfile | null;
  onLogout: () => void;
}) {
  const pathname = usePathname();

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          initial={{ opacity: 0, y: "100%" }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: "100%" }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="fixed inset-0 z-50 flex flex-col md:hidden"
          style={{ background: "var(--bg)" }}
        >
          <div
            className="flex items-center justify-between px-4 py-3 shrink-0"
            style={{
              background: "var(--bg-1)",
              borderBottom: "1px solid var(--border)",
            }}
          >
            <div>
              <p
                className="text-[10px] font-semibold uppercase tracking-widest"
                style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}
              >
                Project 26 · Simulated
              </p>
              <h2
                className="text-base font-semibold"
                style={{ color: "var(--text)", fontFamily: "var(--font-syne)" }}
              >
                Navigation
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation menu"
              className="flex h-8 w-8 items-center justify-center rounded-lg"
              style={{
                background: "var(--bg-2)",
                border: "1px solid var(--border-2)",
                color: "var(--text)",
              }}
            >
              <XMarkIcon className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            <div className="grid grid-cols-2 gap-2">
              {ALL_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    className="flex items-center gap-2.5 rounded-xl p-3 transition-colors"
                    style={{
                      background: isActive ? "var(--bg-3)" : "var(--bg-1)",
                      border: `1px solid ${isActive ? "var(--border-2)" : "var(--border)"}`,
                      color: isActive ? "var(--text)" : "var(--text-2)",
                    }}
                  >
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={1.6} />
                    <span className="text-[13px] font-medium truncate">
                      {item.label}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>

          <div
            className="p-4 shrink-0"
            style={{
              background: "var(--bg-1)",
              borderTop: "1px solid var(--border)",
              paddingBottom: "calc(env(safe-area-inset-bottom) + 16px)",
            }}
          >
            {user ? (
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate" style={{ color: "var(--text)" }}>
                    {user.username}
                  </p>
                  <p className="text-[11px] font-mono truncate" style={{ color: "var(--text-3)" }}>
                    {user.roles.length > 0 ? user.roles.join(", ") : "Superuser"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onLogout();
                  }}
                  className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold"
                  style={{
                    border: "1px solid var(--border-2)",
                    color: "var(--danger)",
                    background: "var(--bg-2)",
                  }}
                >
                  <ArrowRightOnRectangleIcon className="w-4 h-4" />
                  Sign out
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                onClick={onClose}
                className="block w-full rounded-lg px-4 py-2.5 text-center text-xs font-bold"
                style={{
                  background: "var(--text)",
                  color: "var(--bg)",
                  fontFamily: "var(--font-syne)",
                }}
              >
                Sign in
              </Link>
            )}
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
