"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { EllipsisHorizontalIcon } from "@heroicons/react/24/outline";

import { MOBILE_TABS } from "@/components/layout/nav-config";

export function MobileBottomTabs({
  mobileMenuOpen,
  onToggleMenu,
}: {
  mobileMenuOpen: boolean;
  onToggleMenu: () => void;
}) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 left-0 right-0 border-t backdrop-blur-xl md:hidden z-40"
      style={{
        paddingBottom: "calc(env(safe-area-inset-bottom) + 8px)",
        borderColor: "var(--border)",
        background: "color-mix(in srgb, var(--bg-1) 92%, transparent)",
      }}
    >
      <div className="grid grid-cols-5 px-2 pt-2 gap-1">
        {MOBILE_TABS.map((tab) => {
          const isActive =
            tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className="flex flex-col items-center justify-center gap-1 rounded-2xl py-2 transition-colors"
              style={{
                color: isActive ? "var(--text)" : "var(--text-3)",
                background: isActive ? "var(--bg-3)" : "transparent",
              }}
            >
              <Icon className="h-[18px] w-[18px]" strokeWidth={1.6} />
              <span className="text-[10px] font-medium truncate">{tab.shortLabel}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={onToggleMenu}
          className="flex flex-col items-center justify-center gap-1 rounded-2xl py-2 transition-colors"
          style={{
            color: mobileMenuOpen ? "var(--text)" : "var(--text-3)",
            background: mobileMenuOpen ? "var(--bg-3)" : "transparent",
          }}
        >
          <EllipsisHorizontalIcon className="h-5 w-5" />
          <span className="text-[10px] font-medium">More</span>
        </button>
      </div>
    </nav>
  );
}
