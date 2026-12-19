"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Mail,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";

export interface SimulatedOtpState {
  code: string | null;
  expiresAt: string | null;
  recipientEmail: string;
}

export function CampusOtpVerificationCard({
  initialOtp,
  showAccountLink = false,
  onVerified,
}: {
  initialOtp: SimulatedOtpState;
  showAccountLink?: boolean;
  onVerified?: () => void;
}) {
  const router = useRouter();
  const { t, tError, fmtDateTime } = useI18n();
  const [otp, setOtp] = useState<SimulatedOtpState>(initialOtp);
  const [inputCode, setInputCode] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [verified, setVerified] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  const isExpired =
    !otp.code || !otp.expiresAt || new Date(otp.expiresAt).getTime() < Date.now();

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const trimmed = inputCode.trim();
    if (!/^\d{6}$/.test(trimmed)) {
      setFeedback({
        type: "error",
        text: tError("Please enter the 6-digit OTP code."),
      });
      return;
    }

    setVerifying(true);
    try {
      const res = await fetch("/api/auth/campus-otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: tError(data.error ?? "Invalid 6-digit OTP code."),
        });
        return;
      }
      setVerified(true);
      setFeedback({ type: "ok", text: t("campus.verifiedOk") });
      onVerified?.();
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: tError("Network error") });
    } finally {
      setVerifying(false);
    }
  }

  async function handleResend() {
    setFeedback(null);
    setResending(true);
    try {
      const res = await fetch("/api/auth/campus-otp/resend", {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: tError(data.error ?? "Unable to resend OTP."),
        });
        return;
      }
      setOtp(data.simulatedOtp);
      setInputCode("");
      setFeedback({ type: "ok", text: t("campus.resendOk") });
    } catch {
      setFeedback({ type: "error", text: tError("Network error") });
    } finally {
      setResending(false);
    }
  }

  if (verified) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 space-y-3">
        <div className="flex items-start gap-2.5 text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          <div className="space-y-1">
            <p className="text-sm font-bold">{t("campus.verifiedBadge")}</p>
            <p className="text-xs text-emerald-800">{t("campus.verifiedOk")}</p>
          </div>
        </div>
        {showAccountLink && (
          <Link
            href="/account"
            className="inline-flex items-center rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            {t("campus.continueToAccount")}
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-5 space-y-4">
      <div className="flex items-start gap-2.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
          <Mail className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-bold text-amber-950">
            {t("campus.inboxTitle")}
          </h3>
          <p className="mt-0.5 text-xs text-amber-900/90">
            {t("campus.inboxDisclaimer")}
          </p>
          <p className="mt-1 font-mono text-[11px] font-semibold text-amber-800">
            {otp.recipientEmail}
          </p>
        </div>
      </div>

      {/* Simulated Delivered OTP Box */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-white px-4 py-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            {t("campus.otpCodeLabel")}
          </p>
          {otp.code && !isExpired ? (
            <p className="font-mono text-2xl font-bold tracking-[0.28em] text-emerald-700">
              {otp.code}
            </p>
          ) : (
            <p className="text-xs font-semibold text-rose-700">
              {t("campus.otpExpired")}
            </p>
          )}
        </div>
        <div className="text-right text-[11px] text-slate-500">
          {otp.expiresAt && !isExpired && (
            <p>{t("campus.otpExpires", { time: fmtDateTime(otp.expiresAt) })}</p>
          )}
          <button
            type="button"
            disabled={resending}
            onClick={() => void handleResend()}
            className="mt-1.5 inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3 w-3 ${resending ? "animate-spin" : ""}`} />
            {resending ? t("campus.resending") : t("campus.resendBtn")}
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${
            feedback.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {feedback.type === "ok" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <form onSubmit={handleVerify} className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label
            htmlFor="campus-otp-input"
            className="block text-[11px] font-semibold text-slate-700"
          >
            {t("campus.otpInputLabel")}
          </label>
          <input
            id="campus-otp-input"
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={inputCode}
            onChange={(e) =>
              setInputCode(e.target.value.replace(/\D/g, "").slice(0, 6))
            }
            placeholder={t("campus.otpInputPlaceholder")}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tracking-widest focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>
        <button
          type="submit"
          disabled={verifying || inputCode.length !== 6}
          className="inline-flex h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          <ShieldCheck className="h-4 w-4" />
          {verifying ? t("campus.verifying") : t("campus.verifyBtn")}
        </button>
      </form>

      {showAccountLink && (
        <div className="text-right">
          <Link
            href="/account"
            className="text-[11px] font-semibold text-amber-900 underline hover:text-emerald-800"
          >
            {t("campus.continueToAccount")}
          </Link>
        </div>
      )}
    </div>
  );
}
