"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Lock } from "lucide-react";

import { MobileBottomTabs } from "@/components/layout/MobileBottomTabs";
import { MobileMenu } from "@/components/layout/MobileMenu";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { DashboardHeader } from "@/components/ui/DashboardHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { fetchCurrentUser, logoutUser } from "@/services/auth";
import type { UserProfile } from "@/types/api";

interface AppShellProps {
  title: string;
  greeting?: string;
  hideHeader?: boolean;
  headerActionLabel?: string;
  onHeaderAction?: () => void;
  headerRightSlot?: ReactNode;
  children: ReactNode;
}

export function AppShell({
  title,
  greeting = "National Energy Grid · Simulated",
  hideHeader = false,
  headerActionLabel,
  onHeaderAction,
  headerRightSlot,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
    <div
      className="flex h-screen overflow-hidden"
      style={{ background: "var(--bg)", color: "var(--text)" }}
    >
      <Sidebar user={user} onLogout={handleLogout} />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Topbar onOpenMobileMenu={() => setMobileMenuOpen(true)} />

        <main className="flex-1 overflow-y-auto overflow-x-hidden app-main">
          {!hideHeader ? (
            <DashboardHeader
              title={title}
              greeting={greeting}
              actionLabel={headerActionLabel}
              onAction={onHeaderAction}
              rightSlot={headerRightSlot}
            />
          ) : null}

          {!authChecked ? (
            <div className="p-4 md:p-6">
              <p className="text-[12px] font-mono" style={{ color: "var(--text-3)" }}>
                Verifying session...
              </p>
            </div>
          ) : !user ? (
            <div className="p-4 md:p-6">
              <EmptyState
                icon={<Lock className="w-5 h-5" />}
                title="Authentication required"
                description="Sign in with an internal Grid Operator or Administrator account to access simulated grid telemetry and control surfaces."
                action={
                  <Link
                    href="/login"
                    className="inline-flex items-center rounded-lg px-4 py-2 text-xs font-bold transition-opacity hover:opacity-85"
                    style={{
                      background: "var(--text)",
                      color: "var(--bg)",
                      fontFamily: "var(--font-syne)",
                    }}
                  >
                    Sign in
                  </Link>
                }
              />
            </div>
          ) : (
            children
          )}
        </main>
      </div>

      <MobileBottomTabs
        mobileMenuOpen={mobileMenuOpen}
        onToggleMenu={() => setMobileMenuOpen((v) => !v)}
      />
      <MobileMenu
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        user={user}
        onLogout={handleLogout}
      />
    </div>
  );
}
