"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  HeartHandshake,
  PackageOpen,
  RefreshCw,
} from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import { useI18n } from "@/lib/i18n";
import { formatRM } from "@/lib/format";
import { FALLBACK_BOOK_IMAGE } from "@/lib/constraints";

export interface MyBookRow {
  id: string;
  copyId: string;
  title: string;
  author: string;
  category: string;
  shelfLocation: string | null;
  approvedValueSen: number;
  conditionPhotoUrl: string | null;
  status: string;
  lastLoanedAt: string | null;
  idleDays: number;
  idleFlaggedAt: string | null;
  idleNoticeDeadline: string | null;
  ownerConsentAction: string;
  ownerConsentAt: string | null;
}

export function MyBooksClient({ books }: { books: MyBookRow[] }) {
  const router = useRouter();
  const { t, tCategory, tConsentAction, tError, fmtDate } = useI18n();
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  async function recordConsent(
    book: MyBookRow,
    action: "RENEW_STORAGE" | "RETRIEVE" | "DONATE"
  ) {
    const label = tConsentAction(action);
    if (!window.confirm(t("myBooks.confirmConsent", { id: book.copyId, label }))) {
      return;
    }

    setBusyKey(`${book.id}-${action}`);
    setFeedback(null);
    try {
      const res = await fetch(`/api/my-books/${book.id}/consent`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: tError(data.error ?? "Unable to save consent.") });
        return;
      }
      setFeedback({
        type: "ok",
        text:
          action === "RENEW_STORAGE"
            ? t("myBooks.renewOk", { id: book.copyId })
            : t("myBooks.withdrawOk", { id: book.copyId, action: tConsentAction(action) }),
      });
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: tError("Network error") });
    } finally {
      setBusyKey(null);
    }
  }

  if (books.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
        <p className="text-sm font-semibold text-slate-800">
          {t("myBooks.emptyTitle")}
        </p>
        <p className="mt-1 text-xs text-slate-500">{t("myBooks.emptySub")}</p>
        <Link
          href="/submit-book"
          className="mt-4 inline-flex rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
        >
          {t("cat.submitBtn")}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {feedback && (
        <div
          className={`flex items-start gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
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

      {books.map((book) => {
        const isIdleFlagged = Boolean(book.idleFlaggedAt && book.status === "AVAILABLE");

        return (
          <article
            key={book.id}
            className={`rounded-xl border bg-white p-5 shadow-xs ${
              isIdleFlagged ? "border-amber-300" : "border-slate-200"
            }`}
          >
            <div className="flex flex-col gap-4 sm:flex-row">
              <img
                src={book.conditionPhotoUrl || FALLBACK_BOOK_IMAGE}
                alt={book.title}
                className="h-28 w-20 shrink-0 rounded-lg border border-slate-200 object-cover"
              />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/catalogue/${book.id}`}
                      className="font-mono text-xs font-bold text-emerald-700 hover:underline"
                    >
                      {book.copyId}
                    </Link>
                    <StatusBadge status={book.status} />
                  </div>
                  <span className="text-sm font-bold tabular-nums text-slate-900">
                    {formatRM(book.approvedValueSen)}
                  </span>
                </div>

                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    {book.title}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {book.author} · {tCategory(book.category)} · {t("common.shelf")}:{" "}
                    {book.shelfLocation ?? t("common.unassigned")}
                  </p>
                </div>

                <div className="flex flex-wrap gap-4 text-xs text-slate-600">
                  <span>
                    {t("cat.lastLoaned")}:{" "}
                    {book.lastLoanedAt ? fmtDate(book.lastLoanedAt) : t("common.never")} (
                    {t("common.daysIdle", { n: book.idleDays })})
                  </span>
                  <span>
                    {t("myBooks.consentLabel")}{" "}
                    <span className="font-semibold text-slate-800">
                      {tConsentAction(book.ownerConsentAction)}
                    </span>
                    {book.ownerConsentAt && ` (${fmtDate(book.ownerConsentAt)})`}
                  </span>
                </div>

                {isIdleFlagged && (
                  <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <span>
                      {t("myBooks.idleNoticePrefix")} {fmtDate(book.idleFlaggedAt)}.{" "}
                      {t("myBooks.idleNoticeMid")}{" "}
                      <strong>{fmtDate(book.idleNoticeDeadline)}</strong>.{" "}
                      {t("myBooks.idleNoticeSuffix")}
                    </span>
                  </div>
                )}

                {book.status === "AVAILABLE" && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      disabled={busyKey === `${book.id}-RENEW_STORAGE`}
                      onClick={() => void recordConsent(book, "RENEW_STORAGE")}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-50"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      {t("myBooks.renew")}
                    </button>
                    <button
                      type="button"
                      disabled={busyKey === `${book.id}-RETRIEVE`}
                      onClick={() => void recordConsent(book, "RETRIEVE")}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
                    >
                      <PackageOpen className="h-3.5 w-3.5" />
                      {t("myBooks.retrieve")}
                    </button>
                    <button
                      type="button"
                      disabled={busyKey === `${book.id}-DONATE`}
                      onClick={() => void recordConsent(book, "DONATE")}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-teal-300 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 transition hover:bg-teal-100 disabled:opacity-50"
                    >
                      <HeartHandshake className="h-3.5 w-3.5" />
                      {t("myBooks.donate")}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
