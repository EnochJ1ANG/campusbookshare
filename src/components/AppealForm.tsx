"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Send } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export function AppealForm({
  canAppeal,
  hasPendingAppeal,
}: {
  canAppeal: boolean;
  hasPendingAppeal: boolean;
}) {
  const router = useRouter();
  const { t, tError } = useI18n();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (hasPendingAppeal) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-800">
        {t("acc.appealPending")}
      </div>
    );
  }

  if (!canAppeal) {
    return (
      <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs text-emerald-800">
        {t("acc.appealGood")}
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/appeals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(tError(data.error ?? "Unable to submit appeal."));
        return;
      }
      setReason("");
      setSuccess(t("acc.appealSubmitted"));
      router.refresh();
    } catch {
      setError(tError("Network error"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      <div>
        <label htmlFor="appeal-reason" className="block text-xs font-semibold text-slate-700">
          {t("acc.appealLabel")}
        </label>
        <textarea
          id="appeal-reason"
          required
          minLength={15}
          maxLength={1000}
          rows={4}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder={t("acc.appealPlaceholder")}
          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
        />
        <p className="mt-1 text-[11px] text-slate-400">
          {t("acc.appealCharCount", { n: reason.trim().length })}
        </p>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
      >
        <Send className="h-3.5 w-3.5" />
        {submitting ? t("acc.appealSubmitting") : t("acc.appealBtn")}
      </button>
    </form>
  );
}
