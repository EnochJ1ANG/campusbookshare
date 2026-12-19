"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Info,
  Scale,
  X,
} from "lucide-react";
import { CreditTierBadge } from "@/components/CreditTierBadge";
import { StatusBadge } from "@/components/StatusBadge";
import { useI18n } from "@/lib/i18n";
import { formatRM } from "@/lib/format";

export interface AdminDepositRow {
  id: string;
  referenceId: string;
  baseValueSen: number;
  discountPercent: number;
  amountSen: number;
  status: string;
  notes: string | null;
  updatedAt: string;
  borrower: { name: string; matricNo: string; creditScore: number };
  loan: {
    id: string;
    status: string;
    hasDamageDispute: boolean;
    bookCopy: { id: string; copyId: string; title: string; status: string };
  };
}

export function AdminDepositsClient({
  deposits,
}: {
  deposits: AdminDepositRow[];
}) {
  const router = useRouter();
  const { lang, t, tStatus, tError, fmtDateTime } = useI18n();
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  const [disputeTarget, setDisputeTarget] = useState<AdminDepositRow | null>(null);
  const [disputeNotes, setDisputeNotes] = useState("");
  const [nextCopyStatus, setNextCopyStatus] = useState<"KEEP" | "AVAILABLE" | "WITHDRAWN">("AVAILABLE");

  const filtered = deposits.filter((d) => {
    if (filterStatus !== "ALL" && d.status !== filterStatus) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        d.referenceId.toLowerCase().includes(q) ||
        d.loan.bookCopy.copyId.toLowerCase().includes(q) ||
        d.borrower.name.toLowerCase().includes(q) ||
        d.borrower.matricNo.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const sumByStatus = (statuses: string[]) =>
    deposits
      .filter((d) => statuses.includes(d.status))
      .reduce((sum, d) => sum + d.amountSen, 0);

  async function runDepositAction(
    depositId: string,
    payload: {
      action: "CONFIRM" | "MARK_REFUND_PENDING" | "PROCESS_REFUND" | "RESOLVE_DISPUTE";
      notes?: string;
      nextCopyStatus?: "KEEP" | "AVAILABLE" | "WITHDRAWN";
    }
  ) {
    setBusyId(depositId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/deposits/${depositId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: tError(data.error ?? "Unable to update deposit.") });
        return;
      }
      setFeedback({
        type: "ok",
        text: t("dep.updatedOk", {
          ref: data.deposit.referenceId,
          status: tStatus(data.deposit.status),
        }),
      });
      setDisputeTarget(null);
      setDisputeNotes("");
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: tError("Network error") });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="flex items-start gap-2.5 rounded-xl border border-teal-200 bg-teal-50/80 px-4 py-3 text-xs font-medium text-teal-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
          <span>{t("myLoans.depositBanner")}</span>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-[11px] text-slate-700">
          {t("credit.liabilityNote")}
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            {t("dep.kpiHeld")}
          </p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-teal-800">
            {formatRM(sumByStatus(["CONFIRMED", "REFUND_PENDING"]))}
          </p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-800">
            {t("dep.kpiRequired")}
          </p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-amber-900">
            {formatRM(sumByStatus(["REQUIRED"]))}
          </p>
        </div>
        <div className="rounded-xl border border-orange-200 bg-orange-50/60 p-4 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-orange-800">
            {t("dep.kpiRefundPending")}
          </p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-orange-900">
            {formatRM(sumByStatus(["REFUND_PENDING"]))}
          </p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-800">
            {t("dep.kpiRefunded")}
          </p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-900">
            {formatRM(sumByStatus(["REFUNDED"]))}
          </p>
        </div>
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

      {/* Filter & Export */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("dep.searchPlaceholder")}
            aria-label={t("dep.searchPlaceholder")}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs sm:w-64"
          />
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            aria-label={t("common.depositStatus")}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
          >
            <option value="ALL">{t("common.allStatuses")}</option>
            <option value="REQUIRED">{tStatus("REQUIRED")}</option>
            <option value="CONFIRMED">{tStatus("CONFIRMED")}</option>
            <option value="REFUND_PENDING">{tStatus("REFUND_PENDING")}</option>
            <option value="REFUNDED">{tStatus("REFUNDED")}</option>
            <option value="DISPUTED_SETTLED">{tStatus("DISPUTED_SETTLED")}</option>
          </select>
        </div>

        <a
          href={`/api/admin/reports/export?type=deposits&lang=${lang}`}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
        >
          <Download className="h-3.5 w-3.5" />
          {t("adm.exportDep")}
        </a>
      </div>

      {/* Deposits Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-max text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="whitespace-nowrap px-5 py-3">{t("common.refId")}</th>
                <th className="whitespace-nowrap px-4 py-3">{t("common.borrower")}</th>
                <th className="whitespace-nowrap px-4 py-3">{t("home.colCopyBook")}</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">{t("credit.colBaseDiscount")}</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">{t("credit.colPayable")}</th>
                <th className="whitespace-nowrap px-4 py-3">{t("common.status")}</th>
                <th className="min-w-[200px] whitespace-nowrap px-4 py-3">{t("common.notes")}</th>
                <th className="whitespace-nowrap px-5 py-3">{t("common.actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((dep) => (
                <tr key={dep.id} className="align-top hover:bg-slate-50/60">
                  <td className="whitespace-nowrap px-5 py-3.5 font-mono font-bold text-slate-800">
                    {dep.referenceId}
                  </td>
                  <td className="px-4 py-3.5 space-y-1">
                    <p className="font-medium text-slate-900">{dep.borrower.name}</p>
                    <p className="font-mono text-[11px] text-slate-500">
                      {dep.borrower.matricNo}
                    </p>
                    <CreditTierBadge score={dep.borrower.creditScore} showScore />
                  </td>
                  <td className="max-w-[220px] px-4 py-3.5">
                    <Link
                      href={`/catalogue/${dep.loan.bookCopy.id}`}
                      className="font-mono font-semibold text-emerald-700 hover:underline"
                    >
                      {dep.loan.bookCopy.copyId}
                    </Link>
                    <p className="line-clamp-1 text-slate-600">{dep.loan.bookCopy.title}</p>
                    <p className="text-[10px] text-slate-400">
                      {tStatus(dep.loan.bookCopy.status)} · {tStatus(dep.loan.status)}
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right text-xs tabular-nums text-slate-600">
                    <p className="font-medium">{formatRM(dep.baseValueSen)}</p>
                    <span className="mt-0.5 inline-block rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                      {dep.discountPercent > 0 ? `-${dep.discountPercent}%` : "0%"}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right text-sm font-bold tabular-nums text-slate-900">
                    {formatRM(dep.amountSen)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5">
                    <StatusBadge status={dep.status} />
                  </td>
                  <td className="min-w-[200px] max-w-[260px] whitespace-normal px-4 py-3.5 text-slate-600">
                    <p>{dep.notes ?? "—"}</p>
                    <p className="mt-0.5 text-[10px] text-slate-400">
                      {fmtDateTime(dep.updatedAt)}
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 space-y-1.5">
                    {dep.status === "REQUIRED" && (
                      <button
                        type="button"
                        disabled={busyId === dep.id}
                        onClick={() =>
                          void runDepositAction(dep.id, { action: "CONFIRM" })
                        }
                        className="w-full whitespace-nowrap rounded-md bg-teal-600 px-3 py-1.5 font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
                      >
                        {t("dep.confirmBtn")}
                      </button>
                    )}

                    {(dep.status === "REFUND_PENDING" || dep.status === "CONFIRMED") && (
                      <button
                        type="button"
                        disabled={busyId === dep.id}
                        onClick={() =>
                          void runDepositAction(dep.id, { action: "PROCESS_REFUND" })
                        }
                        className="w-full whitespace-nowrap rounded-md bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        {t("dep.refundBtn")}
                      </button>
                    )}

                    {(dep.status === "REFUND_PENDING" ||
                      dep.status === "CONFIRMED" ||
                      dep.loan.bookCopy.status === "UNDER_REVIEW") && (
                      <button
                        type="button"
                        disabled={busyId === dep.id}
                        onClick={() => {
                          setDisputeTarget(dep);
                          setDisputeNotes(dep.notes ?? "");
                          setNextCopyStatus(
                            dep.loan.bookCopy.status === "UNDER_REVIEW"
                              ? "AVAILABLE"
                              : "KEEP"
                          );
                        }}
                        className="inline-flex w-full items-center justify-center gap-1 whitespace-nowrap rounded-md border border-purple-300 bg-purple-50 px-3 py-1.5 font-semibold text-purple-800 hover:bg-purple-100"
                      >
                        <Scale className="h-3 w-3 shrink-0" />
                        {t("dep.resolveBtn")}
                      </button>
                    )}

                    {dep.status === "REFUNDED" && (
                      <span className="whitespace-nowrap text-[11px] text-slate-400">
                        {t("common.completed")}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-8 text-center text-slate-500">
                    {t("dep.noMatches")}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Resolve Dispute Modal */}
      {disputeTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <p className="font-mono text-xs font-bold text-purple-700">
                  {disputeTarget.referenceId} · {formatRM(disputeTarget.amountSen)}
                </p>
                <h3 className="text-base font-bold text-slate-900">
                  {t("dep.resolveTitle")} — {disputeTarget.loan.bookCopy.copyId}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDisputeTarget(null)}
                aria-label={t("common.cancel")}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700">
                  {t("dep.settlementNotesLabel")}
                </label>
                <textarea
                  rows={3}
                  value={disputeNotes}
                  onChange={(e) => setDisputeNotes(e.target.value)}
                  placeholder={t("dep.settlementNotesPlaceholder")}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-purple-500 focus:outline-none"
                />
              </div>

              {disputeTarget.loan.bookCopy.status === "UNDER_REVIEW" && (
                <div>
                  <label className="block font-semibold text-slate-700">
                    {t("dep.nextCopyStatus")} ({disputeTarget.loan.bookCopy.copyId})
                  </label>
                  <select
                    value={nextCopyStatus}
                    onChange={(e) =>
                      setNextCopyStatus(
                        e.target.value as "KEEP" | "AVAILABLE" | "WITHDRAWN"
                      )
                    }
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                  >
                    <option value="AVAILABLE">{t("dep.nextAvail")}</option>
                    <option value="WITHDRAWN">{t("dep.nextWithdrawn")}</option>
                    <option value="KEEP">{t("dep.nextKeep")}</option>
                  </select>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
              <button
                type="button"
                onClick={() => setDisputeTarget(null)}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {t("common.cancel")}
              </button>
              <button
                type="button"
                disabled={busyId === disputeTarget.id}
                onClick={() =>
                  void runDepositAction(disputeTarget.id, {
                    action: "RESOLVE_DISPUTE",
                    notes: disputeNotes,
                    nextCopyStatus,
                  })
                }
                className="rounded-lg bg-purple-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-purple-800 disabled:opacity-50"
              >
                {t("dep.settleSubmit")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
