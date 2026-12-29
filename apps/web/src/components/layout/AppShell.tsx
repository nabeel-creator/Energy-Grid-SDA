"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { APP_ENV } from "@/lib/env";
import { fetchCurrentUser, logoutUser } from "@/services/auth";
import type { UserProfile } from "@/types/api";

const NAV_ITEMS = [
  { href: "/", label: "Overview" },
  { href: "/assets", label: "Grid Assets" },
  { href: "/topology", label: "Grid Topology" },
  { href: "/meters", label: "Smart Meters" },
  { href: "/readings", label: "Meter Readings" },
  { href: "/forecasting", label: "Load Forecasting" },
  { href: "/outages", label: "Outage Management" },
  { href: "/restoration", label: "Restoration Planning" },
  { href: "/der", label: "DER Management" },
  { href: "/demand-response", label: "Demand Response" },
  { href: "/billing", label: "Tariff & Billing" },
  { href: "/status", label: "System Status" },
];

export function AppShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    let active = true;
    fetchCurrentUser()
      .then((profile) => {
        if (active) {
          setUser(profile);
          setAuthChecked(true);
        }
      })
      .catch(() => {
        if (active) {
          setUser(null);
          setAuthChecked(true);
        }
      });
    return () => {
      active = false;
    };
  }, [pathname]);

  function handleLogout() {
    logoutUser();
    setUser(null);
    router.push("/login");
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="border-b border-emerald-900/60 bg-emerald-950/40 px-4 py-1.5 text-center text-xs font-medium text-emerald-300">
        Simulated Academic Environment Only — No Real SCADA or Live Grid Connectivity
      </div>

      <div className="mx-auto flex max-w-7xl flex-col md:flex-row">
        <aside className="w-full border-b border-slate-800 bg-slate-900/40 p-4 md:min-h-[calc(100vh-2rem)] md:w-64 md:border-b-0 md:border-r">
          <div className="mb-6">
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
              Project 26
            </p>
            <h2 className="mt-1 text-base font-bold text-white">
              {APP_ENV.appName}
            </h2>
          </div>

          <nav className="space-y-1" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`block rounded-md px-3 py-2 text-sm font-medium transition ${
                    isActive
                      ? "bg-emerald-600/20 text-emerald-300 border border-emerald-700/50"
                      : "text-slate-300 hover:bg-slate-800/70 hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-8 border-t border-slate-800 pt-4 text-xs">
            {user ? (
              <div className="space-y-2">
                <p className="font-medium text-slate-200">{user.username}</p>
                <p className="text-slate-400">
                  {user.roles.length > 0 ? user.roles.join(", ") : "Superuser"}
                </p>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full rounded border border-slate-700 bg-slate-800 px-3 py-1.5 text-left text-xs font-medium text-slate-200 hover:bg-slate-700"
                >
                  Sign out
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="inline-block rounded bg-emerald-600 px-3 py-1.5 font-medium text-white hover:bg-emerald-500"
              >
                Sign in
              </Link>
            )}
          </div>
        </aside>

        <main className="flex-1 p-6">
          <header className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <h1 className="text-2xl font-bold text-white">{title}</h1>
          </header>

          {!authChecked ? (
            <p className="text-sm text-slate-400">Checking session...</p>
          ) : !user ? (
            <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-6">
              <p className="text-sm text-slate-300">
                Authentication required to view operational grid data.
              </p>
              <Link
                href="/login"
                className="mt-4 inline-block rounded bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500"
              >
                Sign in with Operator Account
              </Link>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
