"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AlertCircle, UserPlus } from "lucide-react";
import {
  CampusOtpVerificationCard,
  type SimulatedOtpState,
} from "@/components/CampusOtpVerificationCard";
import { isStudentUsmEmail } from "@/lib/constraints";
import { useI18n } from "@/lib/i18n";

export function RegisterForm() {
  const { t, tError } = useI18n();
  const [name, setName] = useState("");
  const [matricNo, setMatricNo] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [simulatedOtp, setSimulatedOtp] = useState<SimulatedOtpState | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!isStudentUsmEmail(email)) {
      setError(t("campus.emailDomainErr"));
      return;
    }

    if (password !== confirmPassword) {
      setError(t("auth.passwordMismatch"));
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, matricNo, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(tError(data.error ?? "Unable to register account."));
        return;
      }
      setSimulatedOtp(data.simulatedOtp);
    } catch {
      setError(tError("Network error"));
    } finally {
      setSubmitting(false);
    }
  }

  if (simulatedOtp) {
    return (
      <div className="space-y-4">
        <CampusOtpVerificationCard initialOtp={simulatedOtp} showAccountLink />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      <div>
        <label htmlFor="reg-name" className="block text-xs font-semibold text-slate-700">
          {t("auth.fullName")}
        </label>
        <input
          id="reg-name"
          type="text"
          required
          minLength={2}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t("auth.fullNamePlaceholder")}
          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
        />
      </div>

      <div>
        <label htmlFor="reg-matric" className="block text-xs font-semibold text-slate-700">
          {t("auth.matricNo")}
        </label>
        <input
          id="reg-matric"
          type="text"
          required
          minLength={4}
          value={matricNo}
          onChange={(e) => setMatricNo(e.target.value)}
          placeholder={t("auth.matricPlaceholder")}
          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
        />
      </div>

      <div>
        <label htmlFor="reg-email" className="block text-xs font-semibold text-slate-700">
          {t("auth.email")}
        </label>
        <input
          id="reg-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="name@student.usm.my"
          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
        />
        <p className="mt-1 text-[11px] text-slate-500">
          {t("campus.emailDomainHint")}
        </p>
      </div>

      <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
        {t("campus.immutableNote")}
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="reg-password" className="block text-xs font-semibold text-slate-700">
            {t("auth.password")}
          </label>
          <input
            id="reg-password"
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t("auth.passwordMinPlaceholder")}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>
        <div>
          <label htmlFor="reg-confirm" className="block text-xs font-semibold text-slate-700">
            {t("auth.confirmPassword")}
          </label>
          <input
            id="reg-confirm"
            type="password"
            required
            minLength={6}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder={t("auth.confirmPasswordPlaceholder")}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
      >
        <UserPlus className="h-4 w-4" />
        {submitting ? t("auth.creatingAccount") : t("auth.createAccountBtn")}
      </button>

      <p className="text-center text-xs text-slate-500">
        {t("auth.haveAccount")}{" "}
        <Link href="/login" className="font-semibold text-emerald-700 hover:text-emerald-800">
          {t("nav.signIn")}
        </Link>
      </p>
    </form>
  );
}
