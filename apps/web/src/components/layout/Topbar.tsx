"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bars3Icon,
  BellIcon,
  ChevronRightIcon,
  Cog6ToothIcon,
  MagnifyingGlassIcon,
  MoonIcon,
  SunIcon,
} from "@heroicons/react/24/outline";

import { ALL_NAV_ITEMS } from "@/components/layout/nav-config";

function IconBtn({
  children,
  title,
  onClick,
}: {
  children: ReactNode;
  title?: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      className="flex items-center justify-center w-[25px] h-[25px] rounded-lg transition-colors hover:bg-[var(--bg-3)] hover:text-[var(--text)] shrink-0"
      style={{ border: "1px solid var(--border)", color: "var(--text-3)" }}
    >
      {children}
    </button>
  );
}

export function Topbar({ onOpenMobileMenu }: { onOpenMobileMenu?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [isDark, setIsDark] = useState(true);
  const [searchFocused, setSearchFocused] = useState(false);

  useEffect(() => {
    const stored =
      typeof window !== "undefined" ? localStorage.getItem("app-theme") : null;
    setIsDark(stored !== "light");
  }, []);

  const normalizedQuery = query.startsWith("/")
    ? query.slice(1).trim().toLowerCase()
    : query.trim().toLowerCase();

  const suggestions =
    query.startsWith("/") || (searchFocused && normalizedQuery.length > 0)
      ? ALL_NAV_ITEMS.filter(
          (item) =>
            normalizedQuery === "" ||
            item.label.toLowerCase().includes(normalizedQuery) ||
            item.keyword.includes(normalizedQuery),
        ).slice(0, 8)
      : [];

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
    document.documentElement.classList.toggle("light", !next);
    try {
      localStorage.setItem("app-theme", next ? "dark" : "light");
    } catch {
      // ignore storage errors
    }
  };

  const currentItem = ALL_NAV_ITEMS.find((item) =>
    item.href === "/" ? pathname === "/" : pathname.startsWith(item.href),
  );
  const pageLabel = currentItem?.label ?? "Overview";

  return (
    <header
      className="sticky top-0 flex items-center gap-3 px-3 md:px-4 shrink-0 z-30"
      style={{
        height: "var(--top-h)",
        background: "var(--bg-1)",
        borderBottom: "1px solid var(--border)",
      }}
    >
      {/* Mobile hamburger */}
      <button
        type="button"
        onClick={onOpenMobileMenu}
        aria-label="Open navigation menu"
        className="md:hidden flex items-center justify-center w-[25px] h-[25px] rounded-lg shrink-0"
        style={{ border: "1px solid var(--border)", color: "var(--text-3)" }}
      >
        <Bars3Icon className="w-[14px] h-[14px]" />
      </button>

      {/* Desktop breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="hidden md:flex items-center gap-1.5 flex-1 min-w-0"
      >
        <Link
          href="/"
          className="text-[11px] font-semibold tracking-wider uppercase transition-colors hover:text-[var(--text)]"
          style={{ color: "var(--text-3)", fontFamily: "var(--font-syne)" }}
        >
          NEG
        </Link>
        <ChevronRightIcon className="w-3 h-3 shrink-0" style={{ color: "var(--text-3)" }} />
        <span
          className="text-[11px] font-medium truncate"
          style={{ color: "var(--text-2)" }}
        >
          {pageLabel}
        </span>
      </nav>

      {/* Mobile title */}
      <span
        className="md:hidden flex-1 text-[13px] font-semibold truncate"
        style={{ fontFamily: "var(--font-syne)" }}
      >
        {pageLabel}
      </span>

      {/* Desktop search bar with / slash commands */}
      <div className="hidden md:block relative w-full max-w-sm">
        <MagnifyingGlassIcon
          className="h-3.5 w-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
          style={{ color: "var(--text-3)" }}
        />
        <input
          type="text"
          value={query}
          onFocus={() => setSearchFocused(true)}
          onBlur={() => setTimeout(() => setSearchFocused(false), 140)}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && suggestions.length > 0) {
              router.push(suggestions[0].href);
              setQuery("");
            } else if (e.key === "Escape") {
              setQuery("");
            }
          }}
          placeholder="Search or type / for commands..."
          className="w-full h-6 pl-8 pr-3 rounded-lg text-[12px]"
        />
        <AnimatePresence>
          {suggestions.length > 0 ? (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.12 }}
              className="absolute top-full left-0 right-0 mt-1.5 rounded-xl overflow-hidden z-50 shadow-2xl"
              style={{
                background: "var(--bg-1)",
                border: "1px solid var(--border-2)",
              }}
            >
              {suggestions.map((s) => {
                const Icon = s.icon;
                return (
                  <button
                    key={s.href}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      router.push(s.href);
                      setQuery("");
                    }}
                    className="flex items-center justify-between w-full text-left px-3 py-2 text-[12px] transition-colors hover:bg-[var(--bg-3)]"
                    style={{ color: "var(--text)" }}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Icon className="w-3.5 h-3.5 shrink-0" style={{ color: "var(--text-3)" }} />
                      <span className="truncate font-medium">{s.label}</span>
                    </span>
                    <span
                      className="text-[10px] font-mono shrink-0 ml-2"
                      style={{ color: "var(--text-3)" }}
                    >
                      {s.href}
                    </span>
                  </button>
                );
              })}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-2 shrink-0 ml-auto md:ml-0">
        <span
          className="hidden sm:inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.06em]"
          style={{
            background: "var(--bg-2)",
            border: "1px solid var(--border)",
            color: "var(--success)",
            fontFamily: "var(--font-syne)",
          }}
        >
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ background: "var(--success)" }}
          />
          Simulated
        </span>

        <div className="w-px h-[18px]" style={{ background: "var(--border)" }} />

        <Link href="/outages">
          <IconBtn title="Active Outages">
            <BellIcon className="w-[14px] h-[14px]" />
          </IconBtn>
        </Link>
        <IconBtn title="Toggle theme" onClick={toggleTheme}>
          {isDark ? (
            <SunIcon className="w-[14px] h-[14px]" />
          ) : (
            <MoonIcon className="w-[14px] h-[14px]" />
          )}
        </IconBtn>
        <Link href="/status">
          <IconBtn title="System Status">
            <Cog6ToothIcon className="w-[14px] h-[14px]" />
          </IconBtn>
        </Link>
      </div>
    </header>
  );
}
