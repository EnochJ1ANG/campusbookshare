"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  BellRing,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import { useI18n } from "@/lib/i18n";
import { formatRM } from "@/lib/format";

export interface IdleStockRow {
  id: string;
  copyId: string;
  title: string;
  shelfLocation: string | null;
  approvedValueSen: number;
  status: string;
  lastLoanedAt: string | null;
  createdAt: string;
  idleDays: number;
  idleFlaggedAt: string | null;
  idleNoticeDeadline: string | null;
  ownerConsentAction: string;
  ownerConsentAt: string | null;
  owner: { name: string; matricNo: string; email: string };
}

export function AdminIdleStockClient({
  candidates,
  withdrawnByConsent,
}: {
  candidates: IdleStockRow[];
  withdrawnByConsent: IdleStockRow[];
}) {
  const router = useRouter();
  const { t, tConsentAction, tActionType, tError, fmtDate } = useI18n();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  async function flagIdle(id: string) {
    setBusyId(`flag-${id}`);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/idle-stock/${id}/flag`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: tError(data.error ?? "Unable to flag copy.") });
        return;
      }
      setFeedback({
        type: "ok",
        text: `${tActionType("COPY_FLAGGED_IDLE")}: ${data.book.copyId}`,
      });
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: tError("Network error") });
    } finally {
      setBusyId(null);
    }
  }

  async function withdrawCopy(id: string) {
    setBusyId(`withdraw-${id}`);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/idle-stock/${id}/withdraw`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: tError(data.error ?? "Withdrawal blocked.") });
        return;
      }
      setFeedback({
        type: "ok",
        text: `${tActionType("COPY_WITHDRAWN_BY_CONSENT")}: ${data.book.copyId}`,
      });
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: tError("Network error") });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-900">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
        <p>{t("idle.ruleBanner")}</p>
      </div>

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

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="text-base font-semibold text-slate-900">
            {t("idle.candidatesTitle")} ({candidates.length})
          </h3>
          <p className="text-xs text-slate-500">{t("idle.candidatesSub")}</p>
        </div>

        {candidates.length === 0 ? (
          <p className="px-5 py-8 text-center text-xs text-slate-500">
            {t("idle.empty")}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-max text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="whitespace-nowrap px-3 py-2.5">{t("common.bookCopy")}</th>
                  <th className="whitespace-nowrap px-3 py-2.5">{t("common.owner")}</th>
                  <th className="whitespace-nowrap px-3 py-2.5">{t("idle.colDuration")}</th>
                  <th className="whitespace-nowrap px-3 py-2.5">{t("idle.colNotice")}</th>
                  <th className="whitespace-nowrap px-3 py-2.5">{t("idle.colConsent")}</th>
                  <th className="whitespace-nowrap px-3 py-2.5">{t("common.actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {candidates.map((copy) => {
                  const canWithdraw =
                    (copy.ownerConsentAction === "RETRIEVE" ||
                      copy.ownerConsentAction === "DONATE") &&
                    Boolean(copy.ownerConsentAt);

                  return (
                    <tr key={copy.id} className="align-top hover:bg-slate-50/70">
                      <td className="max-w-[240px] whitespace-normal px-3 py-2.5">
                        <Link
                          href={`/catalogue/${copy.id}`}
                          className="font-mono font-semibold text-emerald-700 hover:underline"
                        >
                          {copy.copyId}
                        </Link>
                        <p className="font-medium text-slate-900">{copy.title}</p>
                        <p className="whitespace-nowrap text-[11px] text-slate-500">
                          {copy.shelfLocation ?? t("common.unassigned")} · {formatRM(copy.approvedValueSen)}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5">
                        <p className="font-medium text-slate-800">{copy.owner.name}</p>
                        <p className="text-[11px] text-slate-500">
                          {copy.owner.matricNo}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5">
                        <span className="inline-flex whitespace-nowrap rounded-full bg-amber-100 px-2.5 py-0.5 font-semibold text-amber-900">
                          {t("common.daysIdle", { n: copy.idleDays })}
                        </span>
                        <p className="mt-1 whitespace-nowrap text-[11px] text-slate-500">
                          {copy.lastLoanedAt
                            ? `${t("cat.lastLoaned")}: ${fmtDate(copy.lastLoanedAt)}`
                            : fmtDate(copy.createdAt)}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5">
                        {copy.idleFlaggedAt ? (
                          <div>
                            <p className="font-semibold text-amber-800">
                              {t("idle.flaggedOn", { date: fmtDate(copy.idleFlaggedAt) })}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {t("idle.deadline", { date: fmtDate(copy.idleNoticeDeadline) })}
                            </p>
                          </div>
                        ) : (
                          <span className="text-slate-400">{t("idle.notFlagged")}</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5">
                        <p className="font-semibold text-slate-800">
                          {tConsentAction(copy.ownerConsentAction)}
                        </p>
                        {copy.ownerConsentAt && (
                          <p className="text-[11px] text-slate-500">
                            {fmtDate(copy.ownerConsentAt)}
                          </p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 space-y-1.5">
                        <button
                          type="button"
                          disabled={busyId === `flag-${copy.id}`}
                          onClick={() => void flagIdle(copy.id)}
                          className="inline-flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-amber-600 px-3 py-1.5 font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                        >
                          <BellRing className="h-3.5 w-3.5 shrink-0" />
                          {t("idle.flagBtn")}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === `withdraw-${copy.id}`}
                          onClick={() => void withdrawCopy(copy.id)}
                          className={`w-full whitespace-nowrap rounded-lg border px-3 py-1.5 font-semibold transition ${
                            canWithdraw
                              ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                              : "border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100"
                          }`}
                        >
                          {canWithdraw ? t("idle.withdrawOkBtn") : t("idle.withdrawBlockedBtn")}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {withdrawnByConsent.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-base font-semibold text-slate-900">
            {t("idle.withdrawnTitle")} ({withdrawnByConsent.length})
          </h3>
          <div className="mt-3 divide-y divide-slate-100 text-xs">
            {withdrawnByConsent.map((copy) => (
              <div
                key={copy.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5"
              >
                <div>
                  <span className="font-mono font-semibold text-slate-700">
                    {copy.copyId}
                  </span>{" "}
                  · <span className="font-medium text-slate-900">{copy.title}</span>
                  <p className="text-[11px] text-slate-500">
                    {t("common.owner")}: {copy.owner.name} · {t("idle.colConsent")}:{" "}
                    {tConsentAction(copy.ownerConsentAction)} ({fmtDate(copy.ownerConsentAt)})
                  </p>
                </div>
                <StatusBadge status={copy.status} />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
