"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, KeyRound, LogIn, ShieldCheck, User } from "lucide-react";
import { useI18n } from "@/lib/i18n";

interface DemoAccount {
  labelKey: "auth.demoAdminLabel" | "auth.demoS1Label" | "auth.demoS2Label" | "auth.demoS3Label";
  noteKey: "auth.demoAdminNote" | "auth.demoS1Note" | "auth.demoS2Note" | "auth.demoS3Note";
  role: "ADMIN" | "STUDENT";
  email: string;
  password: string;
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    labelKey: "auth.demoAdminLabel",
    noteKey: "auth.demoAdminNote",
    role: "ADMIN",
    email: "admin@usm.my",
    password: "admin123",
  },
  {
    labelKey: "auth.demoS1Label",
    noteKey: "auth.demoS1Note",
    role: "STUDENT",
    email: "student1@student.usm.my",
    password: "student123",
  },
  {
    labelKey: "auth.demoS2Label",
    noteKey: "auth.demoS2Note",
    role: "STUDENT",
    email: "student2@student.usm.my",
    password: "student123",
  },
  {
    labelKey: "auth.demoS3Label",
    noteKey: "auth.demoS3Note",
    role: "STUDENT",
    email: "student3@student.usm.my",
    password: "student123",
  },
];

export function LoginForm({
  nextPath,
  initialDemoMode = false,
}: {
  nextPath?: string;
  initialDemoMode?: boolean;
}) {
  const router = useRouter();
  const { t, tError } = useI18n();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [demoMode, setDemoMode] = useState(initialDemoMode);

  useEffect(() => {
    setDemoMode(initialDemoMode);
  }, [initialDemoMode]);

  useEffect(() => {
    let active = true;
    fetch("/api/system/demo-mode", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { demoMode?: boolean } | null) => {
        if (active && typeof data?.demoMode === "boolean") {
          setDemoMode(data.demoMode);
        }
      })
      .catch(() => {
        // Keep server-provided value
      });
    return () => {
      active = false;
    };
  }, []);

  async function performLogin(targetEmail: string, targetPassword: string) {
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail, password: targetPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(tError(data.error ?? "Invalid email or password."));
        return;
      }

      const safeNext =
        nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
          ? nextPath
          : null;

      if (safeNext) {
        router.push(safeNext);
      } else if (data.user?.role === "ADMIN") {
        router.push("/admin");
      } else {
        router.push("/account");
      }
      router.refresh();
    } catch {
      setError(tError("Network error"));
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void performLogin(email, password);
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label
            htmlFor="login-email"
            className="block text-xs font-semibold text-slate-700"
          >
            {t("auth.email")}
          </label>
          <input
            id="login-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@student.usm.my"
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="block text-xs font-semibold text-slate-700"
          >
            {t("auth.password")}
          </label>
          <input
            id="login-password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
        >
          <LogIn className="h-4 w-4" />
          {submitting ? t("auth.signingIn") : t("auth.signInBtn")}
        </button>
      </form>

      <p className="text-center text-xs text-slate-500">
        {t("auth.newStudent")}{" "}
        <Link
          href="/register"
          className="font-semibold text-emerald-700 hover:text-emerald-800"
        >
          {t("auth.createAccountLink")}
        </Link>
      </p>

      {/* Subtle Demo Quick-Login Panel (only when DEMO_MODE.flag or DEMO_MODE=true) */}
      {demoMode && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/80 p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <KeyRound className="h-3.5 w-3.5 text-slate-400" />
            {t("auth.quickLogin")}
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {DEMO_ACCOUNTS.map((acct) => (
              <button
                key={acct.email}
                type="button"
                disabled={submitting}
                onClick={() => {
                  setEmail(acct.email);
                  setPassword(acct.password);
                  void performLogin(acct.email, acct.password);
                }}
                className="flex flex-col items-start rounded-lg border border-slate-200 bg-white px-3 py-2 text-left transition hover:border-emerald-300 hover:bg-emerald-50/40 disabled:opacity-50"
              >
                <div className="flex w-full items-center justify-between gap-1.5">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-800">
                    {acct.role === "ADMIN" ? (
                      <ShieldCheck className="h-3.5 w-3.5 text-teal-600" />
                    ) : (
                      <User className="h-3.5 w-3.5 text-emerald-600" />
                    )}
                    {t(acct.labelKey)}
                  </span>
                </div>
                <span className="mt-0.5 text-[10px] text-slate-500">
                  {t(acct.noteKey)}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
