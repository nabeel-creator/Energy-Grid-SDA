"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { MoonIcon, SunIcon } from "@heroicons/react/24/outline";
import { Bolt } from "lucide-react";

import { ApiError } from "@/lib/api-client";
import { APP_ENV } from "@/lib/env";
import { loginWithCredentials } from "@/services/auth";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    const stored =
      typeof window !== "undefined" ? localStorage.getItem("app-theme") : null;
    setIsDark(stored !== "light");
  }, []);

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

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await loginWithCredentials(username, password);
      router.push("/");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.detail);
      } else {
        setError("Unable to reach authentication service.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main
      className="blueprint-grid relative flex min-h-screen items-center justify-center px-4 py-10"
      style={{ background: "var(--bg)", color: "var(--text)" }}
    >
      <button
        type="button"
        onClick={toggleTheme}
        aria-label="Toggle theme"
        className="fixed right-4 top-4 flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-[var(--bg-3)]"
        style={{
          background: "var(--bg-1)",
          border: "1px solid var(--border-2)",
          color: "var(--text-2)",
        }}
      >
        {isDark ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
      </button>

      <div
        className="w-full max-w-sm rounded-xl p-6"
        style={{
          background: "var(--bg-1)",
          border: "1px solid var(--border-2)",
          boxShadow: "0 20px 50px rgba(0, 0, 0, 0.35)",
        }}
      >
        <div className="flex items-center gap-3 pb-4" style={{ borderBottom: "1px solid var(--border)" }}>
          <div
            className="flex h-9 w-9 items-center justify-center rounded-full shrink-0"
            style={{ background: "var(--text)", color: "var(--bg)" }}
          >
            <Bolt className="h-4 w-4" strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <p
              className="text-[10px] font-semibold uppercase tracking-[0.12em]"
              style={{ color: "var(--success)", fontFamily: "var(--font-syne)" }}
            >
              Project 26 · Simulated
            </p>
            <h1
              className="text-base font-semibold leading-tight truncate"
              style={{ color: "var(--text)", fontFamily: "var(--font-syne)" }}
            >
              {APP_ENV.appName}
            </h1>
          </div>
        </div>

        <p className="mt-4 text-[12px]" style={{ color: "var(--text-3)" }}>
          Sign in with an internal Grid Operator or Administrator account.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div>
            <label
              htmlFor="username"
              className="block text-[10px] font-semibold uppercase tracking-[0.08em]"
              style={{ color: "var(--text-2)", fontFamily: "var(--font-syne)" }}
            >
              Username
            </label>
            <input
              id="username"
              type="text"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="operator"
              className="mt-1.5 w-full h-9 px-3 text-[13px]"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-[10px] font-semibold uppercase tracking-[0.08em]"
              style={{ color: "var(--text-2)", fontFamily: "var(--font-syne)" }}
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 w-full h-9 px-3 text-[13px]"
            />
          </div>

          {error ? (
            <p
              className="rounded-lg px-3 py-2 text-[12px]"
              style={{
                background: "rgba(239, 68, 68, 0.08)",
                border: "1px solid var(--danger)",
                color: "var(--danger)",
              }}
            >
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-9 rounded-lg text-xs font-bold uppercase tracking-[0.08em] transition-opacity hover:opacity-85 active:scale-[0.99] disabled:opacity-50"
            style={{
              background: "var(--text)",
              color: "var(--bg)",
              fontFamily: "var(--font-syne)",
            }}
          >
            {submitting ? "Authenticating..." : "Sign in"}
          </button>
        </form>

        <p
          className="mt-5 pt-3 text-center text-[10px] font-mono"
          style={{
            borderTop: "1px solid var(--border)",
            color: "var(--text-3)",
          }}
        >
          No real SCADA or live power-grid connectivity
        </p>
      </div>
    </main>
  );
}
