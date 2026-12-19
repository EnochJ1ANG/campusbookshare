"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  Clock,
  MessageSquare,
  XCircle,
} from "lucide-react";
import { BookCoverImage } from "@/components/BookCoverImage";
import { CreditTierBadge } from "@/components/CreditTierBadge";
import { StatusBadge } from "@/components/StatusBadge";
import { CREDIT_SCORE_MAX, getCreditTierInfo } from "@/lib/credit";
import { useI18n } from "@/lib/i18n";
import { formatRM } from "@/lib/format";

export interface StudentLoanRow {
  id: string;
  status: string;
  reservedAt: string;
  pickupDeadline: string;
  collectedAt: string | null;
  dueDate: string | null;
  returnedAt: string | null;
  returnConditionNotes: string | null;
  hasDamageDispute: boolean;
  isUnexcusedNoShow: boolean;
  overdueDays: number;
  hoursUntilPickup: number;
  bookCopy: {
    id: string;
    copyId: string;
    title: string;
    author: string;
    shelfLocation: string | null;
    conditionPhotoUrl: string | null;
  };
  deposit: {
    referenceId: string;
    baseValueSen: number;
    discountPercent: number;
    amountSen: number;
    status: string;
    notes: string | null;
  } | null;
}

export function MyLoansClient({
  loans,
  occupiedSlots,
  maxSlots,
  creditScore,
}: {
  loans: StudentLoanRow[];
  occupiedSlots: number;
  maxSlots: number;
  creditScore: number;
}) {
  const router = useRouter();
  const { lang, t, tStatus, tError, fmtDate } = useI18n();
  const creditTier = getCreditTierInfo(creditScore);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msgBusyId, setMsgBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  const reservations = loans.filter((l) => l.status === "RESERVED");
  const activeLoans = loans.filter(
    (l) => l.status === "ON_LOAN" || l.status === "OVERDUE" || l.status === "ESCALATED"
  );
  const historyLoans = loans.filter(
    (l) => l.status === "RETURNED" || l.status === "EXPIRED"
  );

  async function cancelReservation(loan: StudentLoanRow) {
    if (
      !window.confirm(
        t("myLoans.cancelConfirm", {
          id: loan.bookCopy.copyId,
          title: loan.bookCopy.title,
        })
      )
    ) {
      return;
    }

    setBusyId(loan.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/my-loans/${loan.id}/cancel`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: tError(data.error ?? "Unable to cancel.") });
        return;
      }
      setFeedback({
        type: "ok",
        text: t("myLoans.cancelOk", { id: loan.bookCopy.copyId }),
      });
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: tError("Network error") });
    } finally {
      setBusyId(null);
    }
  }

  async function messageAdmin(loanId: string) {
    setMsgBusyId(loanId);
    setFeedback(null);
    try {
      const res = await fetch("/api/messages/threads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loanId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: tError(data.error ?? "Unable to open chat.") });
        return;
      }
      router.push(`/messages?thread=${data.thread.id}`);
    } catch {
      setFeedback({ type: "error", text: tError("Network error") });
    } finally {
      setMsgBusyId(null);
    }
  }

  function renderCountdown(hoursLeft: number) {
    if (hoursLeft <= 0) {
      return (
        <span className="font-semibold text-rose-700">
          {t("myLoans.pickupPassed")}
        </span>
      );
    }
    const days = Math.floor(hoursLeft / 24);
    const hrs = Math.round(hoursLeft % 24);
    return (
      <span className="font-semibold text-sky-800">
        {days > 0
          ? t("myLoans.timeRemaining", { d: days, h: hrs })
          : t("myLoans.hoursRemaining", { h: hrs })}
      </span>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="rounded-xl border border-teal-200 bg-teal-50/80 px-4 py-3 text-xs font-medium text-teal-900">
          {t("myLoans.depositBanner")}
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-[11px] text-slate-700">
          {t("credit.liabilityNote")}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {t("myLoans.activeSlots")}
          </p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
            {occupiedSlots} / {maxSlots}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {t("acc.occupiedSlotsSub")}
          </p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
            {t("credit.scoreLabel")}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <p className="text-2xl font-bold tabular-nums text-emerald-900">
              {creditScore}
              <span className="text-xs font-medium text-emerald-700">
                /{CREDIT_SCORE_MAX}
              </span>
            </p>
            <CreditTierBadge score={creditScore} showDiscount />
          </div>
          <p className="mt-0.5 text-[11px] text-emerald-800">
            {creditTier.discountPercent > 0
              ? t("credit.discountOff", { p: creditTier.discountPercent })
              : t("credit.discountFull")}
          </p>
        </div>
        <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-sky-700">
            {t("myLoans.activeRes")}
          </p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-sky-900">
            {reservations.length}
          </p>
          <p className="mt-0.5 text-[11px] text-sky-800">
            {t("cat.pickupHint")}
          </p>
        </div>
        <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">
            {t("myLoans.borrowedOverdue")}
          </p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-teal-900">
            {activeLoans.length}
          </p>
          <p className="mt-0.5 text-[11px] text-teal-800">
            {t("myLoans.noRenewals")}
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

      {/* Active Reservations */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              {t("myLoans.activeRes")} ({reservations.length})
            </h3>
            <p className="text-xs text-slate-500">{t("myLoans.activeResSub")}</p>
          </div>
          <StatusBadge status="RESERVED" />
        </div>

        {reservations.length === 0 ? (
          <p className="text-xs text-slate-500">
            {t("myLoans.noPendingRes")}{" "}
            <Link href="/catalogue" className="font-semibold text-emerald-700 hover:underline">
              {t("myLoans.browseAvail")}
            </Link>
          </p>
        ) : (
          <div className="space-y-3">
            {reservations.map((loan) => (
              <div
                key={loan.id}
                className="flex flex-col gap-4 rounded-xl border border-sky-200 bg-sky-50/40 p-4 sm:flex-row sm:items-center"
              >
                <BookCoverImage
                  src={loan.bookCopy.conditionPhotoUrl}
                  alt={loan.bookCopy.title}
                  className="h-24 w-16 shrink-0 rounded-lg border border-slate-200 object-cover"
                />
                <div className="min-w-0 flex-1 space-y-1 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/catalogue/${loan.bookCopy.id}`}
                      className="font-mono font-bold text-emerald-700 hover:underline"
                    >
                      {loan.bookCopy.copyId}
                    </Link>
                    <StatusBadge status={loan.status} />
                  </div>
                  <h4 className="text-sm font-semibold text-slate-900">
                    {loan.bookCopy.title}
                  </h4>
                  <p className="flex flex-wrap items-center gap-1.5 text-slate-700">
                    <Clock className="h-3.5 w-3.5 text-sky-600" />
                    {t("common.pickupBy")}{" "}
                    <strong>{fmtDate(loan.pickupDeadline)}</strong> ·{" "}
                    {renderCountdown(loan.hoursUntilPickup)}
                  </p>
                  <p className="text-slate-600">
                    {t("common.shelf")}:{" "}
                    <strong>{loan.bookCopy.shelfLocation ?? t("common.unassigned")}</strong>
                    {loan.deposit && (
                      <>
                        {" "}
                        · {t("common.refId")}:{" "}
                        <span className="rounded bg-white px-1.5 py-0.5 font-mono font-bold text-slate-800 border border-sky-200">
                          {loan.deposit.referenceId}
                        </span>{" "}
                        · {formatRM(loan.deposit.amountSen)}
                        {loan.deposit.discountPercent > 0
                          ? ` · -${loan.deposit.discountPercent}% ${t("val.approvedShort")} ${formatRM(loan.deposit.baseValueSen)}`
                          : ""}{" "}
                        · {tStatus(loan.deposit.status)}
                      </>
                    )}
                  </p>
                </div>
                <div className="flex flex-col gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={msgBusyId === loan.id}
                    onClick={() => void messageAdmin(loan.id)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-teal-300 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800 transition hover:bg-teal-100 disabled:opacity-50"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    {t("myLoans.messageAdmin")}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === loan.id}
                    onClick={() => void cancelReservation(loan)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    {busyId === loan.id ? t("myLoans.cancelling") : t("myLoans.cancelRes")}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Active & Overdue Loans */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              {t("myLoans.activeLoans")} ({activeLoans.length})
            </h3>
            <p className="text-xs text-slate-500">
              {t("myLoans.activeLoansSub")}{" "}
              <strong className="text-slate-700">
                {t("myLoans.noRenewals")}
                {lang === "zh" ? "。" : "."}
              </strong>
            </p>
          </div>
          <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
            {t("myLoans.noRenewals")}
          </span>
        </div>

        {activeLoans.length === 0 ? (
          <p className="text-xs text-slate-500">{t("myLoans.noActiveLoans")}</p>
        ) : (
          <div className="space-y-3">
            {activeLoans.map((loan) => {
              const isOverdue =
                loan.status === "OVERDUE" || loan.status === "ESCALATED" || loan.overdueDays > 0;
              return (
                <div
                  key={loan.id}
                  className={`flex flex-col gap-4 rounded-xl border p-4 sm:flex-row sm:items-center ${
                    isOverdue
                      ? "border-rose-300 bg-rose-50/50"
                      : "border-teal-200 bg-teal-50/40"
                  }`}
                >
                  <BookCoverImage
                    src={loan.bookCopy.conditionPhotoUrl}
                    alt={loan.bookCopy.title}
                    className="h-24 w-16 shrink-0 rounded-lg border border-slate-200 object-cover"
                  />
                  <div className="min-w-0 flex-1 space-y-1 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/catalogue/${loan.bookCopy.id}`}
                        className="font-mono font-bold text-emerald-700 hover:underline"
                      >
                        {loan.bookCopy.copyId}
                      </Link>
                      <StatusBadge status={loan.status} />
                      <span className="rounded bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 border border-slate-200">
                        {t("myLoans.noRenewals")}
                      </span>
                    </div>
                    <h4 className="text-sm font-semibold text-slate-900">
                      {loan.bookCopy.title}
                    </h4>
                    <p className="text-slate-700">
                      {t("common.collected")}: {fmtDate(loan.collectedAt)} · {t("common.due")}:{" "}
                      <strong className={isOverdue ? "text-rose-700" : "text-teal-900"}>
                        {fmtDate(loan.dueDate)}
                      </strong>
                    </p>
                    {isOverdue && (
                      <p className="inline-flex items-center gap-1.5 font-semibold text-rose-700">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        {t("myLoans.overdueWarning", { d: loan.overdueDays })}
                      </p>
                    )}
                    {loan.deposit && (
                      <p className="text-slate-600">
                        {t("common.simulatedDeposit")}:{" "}
                        <span className="font-mono font-semibold text-slate-800">
                          {loan.deposit.referenceId}
                        </span>{" "}
                        · {formatRM(loan.deposit.amountSen)}
                        {loan.deposit.discountPercent > 0
                          ? ` · -${loan.deposit.discountPercent}% ${t("val.approvedShort")} ${formatRM(loan.deposit.baseValueSen)}`
                          : ""}{" "}
                        · {tStatus(loan.deposit.status)}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col gap-2">
                    {loan.dueDate && (
                      <a
                        href={`/api/loans/${loan.id}/calendar.ics`}
                        download={`campusbookshare-${loan.bookCopy.copyId}-due.ics`}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
                      >
                        <CalendarPlus className="h-3.5 w-3.5" />
                        {t("myLoans.addToCalendar")}
                      </a>
                    )}
                    <button
                      type="button"
                      disabled={msgBusyId === loan.id}
                      onClick={() => void messageAdmin(loan.id)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-teal-300 bg-white px-3 py-2 text-xs font-semibold text-teal-800 transition hover:bg-teal-50 disabled:opacity-50"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      {t("myLoans.messageAdmin")}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Historical Loans */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="text-base font-semibold text-slate-900">
            {t("myLoans.history")} ({historyLoans.length})
          </h3>
        </div>
        {historyLoans.length === 0 ? (
          <p className="px-5 py-6 text-xs text-slate-500">{t("myLoans.noHistory")}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">{t("common.bookCopy")}</th>
                  <th className="px-4 py-3">{t("common.status")}</th>
                  <th className="px-4 py-3">{t("common.dueReturned")}</th>
                  <th className="px-4 py-3">{t("common.simulatedDeposit")}</th>
                  <th className="px-5 py-3">{t("common.notes")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {historyLoans.map((loan) => (
                  <tr key={loan.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3">
                      <Link
                        href={`/catalogue/${loan.bookCopy.id}`}
                        className="font-mono font-semibold text-emerald-700 hover:underline"
                      >
                        {loan.bookCopy.copyId}
                      </Link>
                      <p className="font-medium text-slate-900">{loan.bookCopy.title}</p>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={loan.status} />
                      {loan.isUnexcusedNoShow && (
                        <p className="mt-1 text-[10px] font-semibold text-rose-700">
                          {t("myLoans.unexcusedNoShow")}
                        </p>
                      )}
                      {loan.hasDamageDispute && (
                        <p className="mt-1 text-[10px] font-semibold text-orange-700">
                          {t("myLoans.damageDispute")}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      <p>{t("common.reserved")}: {fmtDate(loan.reservedAt)}</p>
                      {loan.returnedAt && (
                        <p className="text-emerald-700">
                          {t("common.returned")}: {fmtDate(loan.returnedAt)}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {loan.deposit ? (
                        <div>
                          <p className="font-semibold text-slate-900">
                            {formatRM(loan.deposit.amountSen)}
                          </p>
                          <p className="font-mono text-[11px] text-slate-500">
                            {loan.deposit.referenceId} · {tStatus(loan.deposit.status)}
                          </p>
                        </div>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {loan.returnConditionNotes ?? loan.deposit?.notes ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Student Simulated Deposit Summary */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="text-base font-semibold text-slate-900">
            {t("myLoans.myDeposits")}
          </h3>
          <p className="text-xs text-slate-500">{t("myLoans.myDepositsSub")}</p>
        </div>
        {loans.filter((l) => l.deposit).length === 0 ? (
          <p className="px-5 py-6 text-xs text-slate-500">{t("myLoans.noDeposits")}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-2.5">{t("common.refId")}</th>
                  <th className="px-4 py-2.5">{t("common.copyId")}</th>
                  <th className="px-4 py-2.5 text-right">{t("credit.colBaseDiscount")}</th>
                  <th className="px-4 py-2.5 text-right">{t("credit.colPayable")}</th>
                  <th className="px-4 py-2.5">{t("common.status")}</th>
                  <th className="px-5 py-2.5">{t("common.notes")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loans
                  .filter((l) => l.deposit)
                  .map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-2.5 font-mono font-semibold text-slate-800">
                        {l.deposit!.referenceId}
                      </td>
                      <td className="px-4 py-2.5 font-mono font-semibold text-emerald-700">
                        {l.bookCopy.copyId}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-slate-600">
                        <span>{formatRM(l.deposit!.baseValueSen)}</span>{" "}
                        <span className="rounded bg-emerald-50 px-1 py-0.5 text-[10px] font-semibold text-emerald-700">
                          {l.deposit!.discountPercent > 0
                            ? `-${l.deposit!.discountPercent}%`
                            : "0%"}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold tabular-nums text-slate-900">
                        {formatRM(l.deposit!.amountSen)}
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusBadge status={l.deposit!.status} />
                      </td>
                      <td className="px-5 py-2.5 text-slate-600">
                        {l.deposit!.notes ?? "—"}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
