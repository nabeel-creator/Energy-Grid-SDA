"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import {
  ArrowRightOnRectangleIcon,
  Cog6ToothIcon,
  EllipsisHorizontalIcon,
} from "@heroicons/react/24/outline";

import { BrandIcon, MORE_NAV_ITEMS, PRIMARY_NAV_ITEMS } from "@/components/layout/nav-config";
import type { UserProfile } from "@/types/api";

const overlayVariants: Variants = {
  hidden: { opacity: 0, x: -8 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.14, ease: "easeOut" } },
  exit: { opacity: 0, x: -8, transition: { duration: 0.1, ease: "easeIn" } },
};

interface SidebarProps {
  user: UserProfile | null;
  onLogout: () => void;
}

export function Sidebar({ user, onLogout }: SidebarProps) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const moreTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const userTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const openMore = () => {
    if (moreTimer.current) clearTimeout(moreTimer.current);
    setUserMenuOpen(false);
    setMoreOpen(true);
  };
  const closeMore = () => {
    moreTimer.current = setTimeout(() => setMoreOpen(false), 150);
  };

  const openUser = () => {
    if (userTimer.current) clearTimeout(userTimer.current);
    setMoreOpen(false);
    setUserMenuOpen(true);
  };
  const closeUser = () => {
    userTimer.current = setTimeout(() => setUserMenuOpen(false), 150);
  };

  const isRouteActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const isMoreActive = MORE_NAV_ITEMS.some((item) => isRouteActive(item.href));
  const initial = user?.username?.charAt(0)?.toUpperCase() ?? "G";

  return (
    <div className="hidden md:block">
      <div className="fixed left-1 bottom-1 z-50" style={{ height: "93vh" }}>
        <aside
          className="flex flex-col h-full"
          style={{
            width: "var(--sidebar-w)",
            background: "var(--bg-1)",
            border: "1px solid var(--border-2)",
            borderRadius: "6px",
          }}
        >
          {/* Logo */}
          <div
            className="flex items-center justify-center p-2 shrink-0"
            style={{ borderBottom: "1px solid var(--border)" }}
          >
            <Link
              href="/"
              title="National Energy Grid Platform"
              className="w-9 h-9 rounded-full flex items-center justify-center transition-colors hover:opacity-85"
              style={{
                background: "var(--text)",
                color: "var(--bg)",
              }}
            >
              <BrandIcon className="w-4 h-4" strokeWidth={2.2} />
            </Link>
          </div>

          {/* Primary Nav Items (6 visible + More flyout) */}
          <nav
            className="flex-1 flex flex-col items-center py-2 gap-1.5 overflow-hidden"
            aria-label="Primary navigation"
          >
            {PRIMARY_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = isRouteActive(item.href);
              return (
                <Link key={item.href} href={item.href} title={item.label}>
                  <span
                    className="relative flex flex-col items-center justify-center w-11 h-11 rounded-lg transition-colors cursor-pointer hover:bg-[var(--bg-2)] hover:text-[var(--text)]"
                    style={{
                      background: isActive ? "var(--bg-3)" : "transparent",
                      color: isActive ? "var(--text)" : "var(--text-2)",
                    }}
                  >
                    {isActive ? (
                      <span
                        className="absolute -left-1.5 w-1 h-5 rounded-full"
                        style={{ background: "var(--text)" }}
                      />
                    ) : null}
                    <Icon className="w-[17px] h-[17px]" strokeWidth={1.6} />
                    <span className="text-[9px] font-medium truncate mt-0.5 max-w-[42px]">
                      {item.shortLabel}
                    </span>
                  </span>
                </Link>
              );
            })}

            {/* More overflow flyout trigger */}
            <div
              className="mt-1"
              onMouseEnter={openMore}
              onMouseLeave={closeMore}
            >
              <button
                type="button"
                aria-label="More modules"
                onClick={() => setMoreOpen((v) => !v)}
                className="relative flex flex-col items-center justify-center w-11 h-11 rounded-lg transition-colors cursor-pointer hover:bg-[var(--bg-2)] hover:text-[var(--text)]"
                style={{
                  background: isMoreActive || moreOpen ? "var(--bg-3)" : "transparent",
                  color: isMoreActive || moreOpen ? "var(--text)" : "var(--text-2)",
                }}
              >
                {isMoreActive ? (
                  <span
                    className="absolute -left-1.5 w-1 h-5 rounded-full"
                    style={{ background: "var(--text)" }}
                  />
                ) : null}
                <EllipsisHorizontalIcon className="w-[18px] h-[18px]" strokeWidth={1.8} />
                <span className="text-[9px] font-medium mt-0.5">More</span>
              </button>
            </div>
          </nav>

          {/* Bottom User Avatar + Status Ring */}
          <div
            className="flex items-center justify-center p-2.5 shrink-0"
            style={{ borderTop: "1px solid var(--border)" }}
            onMouseEnter={openUser}
            onMouseLeave={closeUser}
          >
            <button
              type="button"
              aria-label="Operator account"
              onClick={() => setUserMenuOpen((v) => !v)}
              className="relative flex items-center justify-center w-8 h-8 cursor-pointer"
            >
              <svg
                className="absolute inset-0 w-full h-full -rotate-90"
                viewBox="0 0 32 32"
              >
                <circle
                  cx="16"
                  cy="16"
                  r="14.5"
                  fill="none"
                  stroke="var(--bg-3)"
                  strokeWidth="1.8"
                />
                <circle
                  cx="16"
                  cy="16"
                  r="14.5"
                  fill="none"
                  stroke={user ? "var(--success)" : "var(--warning)"}
                  strokeWidth="1.8"
                  strokeDasharray={2 * Math.PI * 14.5}
                  strokeDashoffset={2 * Math.PI * 14.5 * (user ? 0.15 : 0.7)}
                  strokeLinecap="round"
                />
              </svg>
              <div
                className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-semibold uppercase"
                style={{
                  background: "var(--bg-3)",
                  border: "1px solid var(--border-2)",
                  color: "var(--text)",
                  fontFamily: "var(--font-syne)",
                }}
              >
                {initial}
              </div>
            </button>
          </div>
        </aside>
      </div>

      {/* Hover "More" Modules Flyout */}
      <AnimatePresence>
        {moreOpen ? (
          <motion.div
            variants={overlayVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            onMouseEnter={openMore}
            onMouseLeave={closeMore}
            className="fixed z-40 flex flex-col p-2 rounded-lg"
            style={{
              left: "calc(var(--sidebar-w) + 8px)",
              bottom: "72px",
              width: 224,
              background: "var(--bg-1)",
              border: "1px solid var(--border-2)",
              boxShadow: "8px 0 24px rgba(0,0,0,0.45)",
            }}
          >
            <p
              className="px-2.5 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-[0.08em]"
              style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}
            >
              Grid Modules
            </p>
            <div className="my-1 h-px" style={{ background: "var(--border)" }} />
            <div className="flex flex-col gap-0.5">
              {MORE_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = isRouteActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMoreOpen(false)}
                    className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[12px] transition-colors hover:bg-[var(--bg-3)]"
                    style={{
                      background: isActive ? "var(--bg-3)" : "transparent",
                      color: isActive ? "var(--text)" : "var(--text-2)",
                    }}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.6} />
                    <div className="min-w-0">
                      <p className="font-medium truncate">{item.label}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Hover User Menu Overlay */}
      <AnimatePresence>
        {userMenuOpen ? (
          <motion.div
            variants={overlayVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            onMouseEnter={openUser}
            onMouseLeave={closeUser}
            className="fixed bottom-1 z-40 flex flex-col p-2 rounded-lg"
            style={{
              left: "calc(var(--sidebar-w) + 8px)",
              width: 224,
              background: "var(--bg-1)",
              border: "1px solid var(--border-2)",
              boxShadow: "8px 0 24px rgba(0,0,0,0.45)",
            }}
          >
            {user ? (
              <>
                <div className="px-2.5 py-1.5">
                  <p
                    className="text-[13px] font-semibold truncate"
                    style={{ color: "var(--text)" }}
                  >
                    {user.username}
                  </p>
                  <p
                    className="text-[11px] truncate font-mono"
                    style={{ color: "var(--text-3)" }}
                  >
                    {user.roles.length > 0 ? user.roles.join(", ") : "Superuser"}
                  </p>
                </div>
                <div className="my-1 h-px" style={{ background: "var(--border)" }} />
                <Link
                  href="/status"
                  onClick={() => setUserMenuOpen(false)}
                  className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[12px] transition-colors hover:bg-[var(--bg-3)]"
                  style={{ color: "var(--text-2)" }}
                >
                  <Cog6ToothIcon className="w-3.5 h-3.5" /> System Status
                </Link>
                <div className="my-1 h-px" style={{ background: "var(--border)" }} />
                <button
                  type="button"
                  onClick={() => {
                    setUserMenuOpen(false);
                    onLogout();
                  }}
                  className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[12px] text-left transition-colors hover:bg-red-500/10"
                  style={{ color: "var(--danger)" }}
                >
                  <ArrowRightOnRectangleIcon className="w-3.5 h-3.5" /> Log out
                </button>
              </>
            ) : (
              <Link
                href="/login"
                onClick={() => setUserMenuOpen(false)}
                className="flex items-center justify-center px-3 py-2 rounded-lg text-[12px] font-bold"
                style={{
                  background: "var(--text)",
                  color: "var(--bg)",
                  fontFamily: "var(--font-syne)",
                }}
              >
                Sign in
              </Link>
            )}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
