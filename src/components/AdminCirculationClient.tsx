"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  RefreshCw,
  ShieldAlert,
  TimerOff,
  Upload,
  X,
} from "lucide-react";
import { CampusVerifiedBadge } from "@/components/CampusVerifiedBadge";
import { StatusBadge } from "@/components/StatusBadge";
import { useI18n } from "@/lib/i18n";
import { formatRM } from "@/lib/format";
import { compressImageToDataUrl } from "@/lib/image-compress";
import { BookCoverImage } from "@/components/BookCoverImage";
import { FALLBACK_BOOK_IMAGE } from "@/lib/constraints";

export interface CirculationLoanRow {
  id: string;
  status: string;
  reservedAt: string;
  pickupDeadline: string;
  collectedAt: string | null;
  dueDate: string | null;
  overdueDays: number;
  isPastPickup: boolean;
  bookCopy: {
    id: string;
    copyId: string;
    title: string;
    shelfLocation: string | null;
    conditionNotes: string;
    conditionPhotoUrl: string | null;
    approvedValueSen: number;
  };
  borrower: {
    id: string;
    name: string;
    matricNo: string;
    email: string;
    isCampusVerified: boolean;
    noShowCount60d: number;
    isRestrictedList: boolean;
  };
  deposit: {
    referenceId: string;
    amountSen: number;
    status: string;
  } | null;
}

export interface FlaggedNoShowStudent {
  id: string;
  name: string;
  matricNo: string;
  noShowCount60d: number;
  restrictedUntil: string | null;
  isRestrictedList: boolean;
}

type DeskTab = "collect" | "expiry" | "return" | "overdue";

export function AdminCirculationClient({
  reservations,
  activeLoans,
  overdueLoans,
  flaggedStudents,
}: {
  reservations: CirculationLoanRow[];
  activeLoans: CirculationLoanRow[];
  overdueLoans: CirculationLoanRow[];
  flaggedStudents: FlaggedNoShowStudent[];
}) {
  const router = useRouter();
  const { t, tStatus, tActionType, tError, fmtDate } = useI18n();
  const [tab, setTab] = useState<DeskTab>("collect");
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  const [verifyInputs, setVerifyInputs] = useState<
    Record<string, { copyId: string; matricNo: string }>
  >(() =>
    Object.fromEntries(
      reservations.map((r) => [
        r.id,
        { copyId: r.bookCopy.copyId, matricNo: r.borrower.matricNo },
      ])
    )
  );
  const [matricCardChecked, setMatricCardChecked] = useState<
    Record<string, boolean>
  >({});

  const [expiryResult, setExpiryResult] = useState<{
    expiredCount: number;
    expiredLoans: { id: string; copyId: string; matricNo: string; newNoShowCount: number }[];
    flaggedForRestrictionReview: { id: string; name: string; matricNo: string; noShowCount60d: number }[];
  } | null>(null);

  const [inspectingLoan, setInspectingLoan] = useState<CirculationLoanRow | null>(null);
  const [returnNotes, setReturnNotes] = useState("");
  const [returnPhotoUrl, setReturnPhotoUrl] = useState(FALLBACK_BOOK_IMAGE);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const pastPickupCount = reservations.filter((r) => r.isPastPickup).length;
  const escalationQueue = overdueLoans.filter((l) => l.overdueDays >= 14);

  async function handleCollect(loan: CirculationLoanRow) {
    const input = verifyInputs[loan.id] ?? {
      copyId: loan.bookCopy.copyId,
      matricNo: loan.borrower.matricNo,
    };
    const isCardChecked = Boolean(matricCardChecked[loan.id]);
    if (!isCardChecked) {
      setFeedback({
        type: "error",
        text: t("circ.matricCardRequiredHint"),
      });
      return;
    }
    setBusyKey(`collect-${loan.id}`);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/circulation/${loan.id}/collect`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          verifiedCopyId: input.copyId,
          verifiedMatricNo: input.matricNo,
          matricCardVerifiedOnPickup: isCardChecked,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: tError(data.error ?? "Failed to issue book.") });
        return;
      }
      setFeedback({
        type: "ok",
        text: `${tActionType("LOAN_COLLECTED_ISSUED")}: ${loan.bookCopy.copyId} · ${data.deposit.referenceId} (${fmtDate(data.loan.dueDate)})`,
      });
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: tError("Network error") });
    } finally {
      setBusyKey(null);
    }
  }

  async function handleRunExpiry() {
    setBusyKey("expiry");
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/circulation/expire-uncollected", {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: tError(data.error ?? "Expiry check failed.") });
        return;
      }
      setExpiryResult(data);
      setFeedback({
        type: "ok",
        text: `${tActionType("RESERVATION_EXPIRED_NOSHOW")}: ${data.expiredCount}`,
      });
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: tError("Network error") });
    } finally {
      setBusyKey(null);
    }
  }

  async function handleSyncOverdue() {
    setBusyKey("sync-overdue");
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/circulation/sync-overdue", {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: tError(data.error ?? "Sync failed.") });
        return;
      }
      setFeedback({
        type: "ok",
        text: `${tActionType("LOAN_AUTO_MARKED_OVERDUE")}: ${data.overdueMarkedCount}`,
      });
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: tError("Network error") });
    } finally {
      setBusyKey(null);
    }
  }

  async function handleReturnPhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const compressedDataUrl = await compressImageToDataUrl(file, 800, 0.75);
      setReturnPhotoUrl(compressedDataUrl);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Photo upload failed.";
      setFeedback({ type: "error", text: tError(msg) });
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function submitReturn(outcome: "OK" | "DAMAGED_DISPUTED") {
    if (!inspectingLoan) return;
    const notes =
      returnNotes.trim() ||
      (outcome === "OK"
        ? "Returned in good condition matching intake record."
        : "Damage observed during return inspection.");

    setBusyKey(`return-${inspectingLoan.id}`);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/circulation/${inspectingLoan.id}/return`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          outcome,
          returnConditionNotes: notes,
          returnConditionPhotoUrl: returnPhotoUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: tError(data.error ?? "Return processing failed.") });
        return;
      }
      setFeedback({
        type: "ok",
        text: `${tActionType(outcome === "OK" ? "LOAN_RETURNED_OK" : "LOAN_RETURNED_DISPUTED")}: ${inspectingLoan.bookCopy.copyId}`,
      });
      setInspectingLoan(null);
      setReturnNotes("");
      setReturnPhotoUrl(FALLBACK_BOOK_IMAGE);
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: tError("Network error") });
    } finally {
      setBusyKey(null);
    }
  }

  async function handleEscalate(loan: CirculationLoanRow) {
    setBusyKey(`escalate-${loan.id}`);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/circulation/${loan.id}/escalate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          addToRestrictedList: true,
          reason: `Loan ${loan.bookCopy.copyId} overdue by ${loan.overdueDays} days (≥ 14-day escalation).`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: tError(data.error ?? "Escalation failed.") });
        return;
      }
      setFeedback({
        type: "ok",
        text: `${tActionType("LOAN_ESCALATED_14D")}: ${loan.bookCopy.copyId} (${loan.borrower.matricNo})`,
      });
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: tError("Network error") });
    } finally {
      setBusyKey(null);
    }
  }

  const tabs: { id: DeskTab; label: string; count: number; badgeClass?: string }[] = [
    { id: "collect", label: t("circ.tabCollect"), count: reservations.length },
    {
      id: "expiry",
      label: t("circ.tabExpiry"),
      count: pastPickupCount,
      badgeClass: pastPickupCount > 0 ? "bg-amber-100 text-amber-900" : undefined,
    },
    { id: "return", label: t("circ.tabReturn"), count: activeLoans.length },
    {
      id: "overdue",
      label: t("circ.tabOverdue"),
      count: overdueLoans.length,
      badgeClass: escalationQueue.length > 0 ? "bg-rose-100 text-rose-900" : undefined,
    },
  ];

  return (
    <div className="space-y-6">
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

      {/* Desk Sub-Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tb) => (
          <button
            key={tb.id}
            type="button"
            onClick={() => setTab(tb.id)}
            className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
              tab === tb.id
                ? "border-emerald-300 bg-emerald-600 text-white shadow-xs"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <span>{tb.label}</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                tab === tb.id
                  ? "bg-white/20 text-white"
                  : tb.badgeClass ?? "bg-slate-100 text-slate-700"
              }`}
            >
              {tb.count}
            </span>
          </button>
        ))}
      </div>

      {/* TAB 1: Collect / Issue Book */}
      {tab === "collect" && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              {t("circ.collectTitle")} ({reservations.length})
            </h3>
            <p className="text-xs text-slate-500">{t("circ.collectSub")}</p>
          </div>
          {reservations.length === 0 ? (
            <p className="text-xs text-slate-500">{t("circ.noReservations")}</p>
          ) : (
            <div className="space-y-4">
              {reservations.map((loan) => {
                const input = verifyInputs[loan.id] ?? {
                  copyId: loan.bookCopy.copyId,
                  matricNo: loan.borrower.matricNo,
                };
                return (
                  <div
                    key={loan.id}
                    className={`rounded-xl border p-4 space-y-3 ${
                      loan.isPastPickup
                        ? "border-amber-300 bg-amber-50/40"
                        : "border-slate-200 bg-slate-50/60"
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2 text-xs">
                      <div>
                        <p className="font-mono font-bold text-emerald-700">
                          {loan.bookCopy.copyId} · {loan.bookCopy.shelfLocation ?? t("common.unassigned")}
                        </p>
                        <h4 className="text-sm font-semibold text-slate-900">
                          {loan.bookCopy.title}
                        </h4>
                        <p className="text-slate-600">
                          {t("common.borrower")}: <strong>{loan.borrower.name}</strong> ({loan.borrower.matricNo}) · {t("common.pickupBy")}:{" "}
                          <strong className={loan.isPastPickup ? "text-rose-700" : ""}>
                            {fmtDate(loan.pickupDeadline)}
                          </strong>
                          {loan.isPastPickup && ` ${t("circ.pastDeadline")}`}
                        </p>
                      </div>
                      <div className="text-right">
                        {loan.deposit && (
                          <>
                            <p className="font-bold text-slate-900">
                              {formatRM(loan.deposit.amountSen)}
                            </p>
                            <p className="font-mono text-[11px] text-slate-500">
                              {loan.deposit.referenceId} · {tStatus(loan.deposit.status)}
                            </p>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Prominent Borrower Identity Panel */}
                    <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="space-y-0.5">
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                            {t("circ.borrowerIdentityTitle")}
                          </p>
                          <p className="font-semibold text-slate-900">
                            {loan.borrower.name}{" "}
                            <span className="font-mono text-slate-600">
                              ({loan.borrower.matricNo})
                            </span>
                          </p>
                          <p className="font-mono text-[11px] text-slate-500">
                            {loan.borrower.email}
                          </p>
                        </div>
                        <CampusVerifiedBadge verified={loan.borrower.isCampusVerified} />
                      </div>
                      <label className="flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50/70 px-2.5 py-2 text-[11px] font-medium text-emerald-950 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(matricCardChecked[loan.id])}
                          onChange={(e) =>
                            setMatricCardChecked((prev) => ({
                              ...prev,
                              [loan.id]: e.target.checked,
                            }))
                          }
                          className="mt-0.5 rounded border-emerald-400 text-emerald-600 focus:ring-emerald-500"
                        />
                        <span>{t("circ.matricCardCheckbox")}</span>
                      </label>
                    </div>

                    <div className="grid gap-3 md:grid-cols-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700">
                          {t("circ.verifyCopyId")}
                        </label>
                        <input
                          type="text"
                          value={input.copyId}
                          onChange={(e) =>
                            setVerifyInputs((prev) => ({
                              ...prev,
                              [loan.id]: { ...input, copyId: e.target.value },
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700">
                          {t("circ.verifyMatric")}
                        </label>
                        <input
                          type="text"
                          value={input.matricNo}
                          onChange={(e) =>
                            setVerifyInputs((prev) => ({
                              ...prev,
                              [loan.id]: { ...input, matricNo: e.target.value },
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs"
                        />
                      </div>
                      <div className="flex flex-col justify-end gap-1">
                        <button
                          type="button"
                          disabled={
                            busyKey === `collect-${loan.id}` ||
                            !matricCardChecked[loan.id]
                          }
                          onClick={() => void handleCollect(loan)}
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <ClipboardCheck className="h-3.5 w-3.5" />
                          {t("circ.issueBtn")}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: Expire Uncollected Reservations */}
      {tab === "expiry" && (
        <section className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  {t("circ.expiryTitle")}
                </h3>
                <p className="text-xs text-slate-500">{t("circ.expirySub")}</p>
              </div>
              <button
                type="button"
                disabled={busyKey === "expiry"}
                onClick={() => void handleRunExpiry()}
                className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
              >
                <TimerOff className="h-4 w-4" />
                {busyKey === "expiry" ? t("circ.running") : t("circ.runExpiryBtn")}
              </button>
            </div>

            <div className="rounded-lg bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
              {t("circ.pastPickupCount")} <strong>{pastPickupCount}</strong>
            </div>

            {expiryResult && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs space-y-1">
                <p className="font-semibold text-emerald-900">
                  {tActionType("RESERVATION_EXPIRED_NOSHOW")}: {expiryResult.expiredCount}
                </p>
                {expiryResult.expiredLoans.map((x) => (
                  <p key={x.id} className="text-emerald-800">
                    • {x.copyId} ({x.matricNo}) → {tStatus("EXPIRED")} ({x.newNoShowCount})
                  </p>
                ))}
                {expiryResult.flaggedForRestrictionReview.length > 0 && (
                  <p className="font-semibold text-rose-700 pt-1">
                    {t("circ.flaggedReviewTitle")}:{" "}
                    {expiryResult.flaggedForRestrictionReview
                      .map((u) => `${u.name} (${u.matricNo}, ${u.noShowCount60d})`)
                      .join(", ")}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                {t("circ.flaggedReviewTitle")}
              </h3>
              <Link href="/admin/users" className="text-xs font-semibold text-emerald-700 hover:underline">
                {t("circ.openUsersLink")}
              </Link>
            </div>
            {flaggedStudents.length === 0 ? (
              <p className="text-xs text-slate-500">{t("circ.noFlagged")}</p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {flaggedStudents.map((s) => (
                  <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <div>
                      <p className="font-semibold text-slate-900">
                        {s.name} ({s.matricNo})
                      </p>
                      <p className="text-slate-500">
                        {t("users.colNoShows")}:{" "}
                        <strong className="text-rose-700">{s.noShowCount60d}</strong> ·{" "}
                        {s.restrictedUntil
                          ? t("acc.activeUntil", { date: fmtDate(s.restrictedUntil) })
                          : t("users.apply7d")}
                      </p>
                    </div>
                    <Link
                      href="/admin/users"
                      className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1 font-semibold text-amber-900 hover:bg-amber-100"
                    >
                      {t("circ.reviewInUsers")}
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB 3: Return Inspection */}
      {tab === "return" && (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="border-b border-slate-200 px-5 py-4">
            <h3 className="text-base font-semibold text-slate-900">
              {t("circ.returnTitle")} ({activeLoans.length})
            </h3>
            <p className="text-xs text-slate-500">{t("circ.returnSub")}</p>
          </div>
          {activeLoans.length === 0 ? (
            <p className="px-5 py-8 text-center text-xs text-slate-500">
              {t("circ.noLoansOut")}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">{t("common.bookCopy")}</th>
                    <th className="px-4 py-3">{t("common.borrower")}</th>
                    <th className="px-4 py-3">{t("common.status")}</th>
                    <th className="px-4 py-3">{t("common.simulatedDeposit")}</th>
                    <th className="px-5 py-3 text-right">{t("common.actions")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeLoans.map((loan) => (
                    <tr key={loan.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3">
                        <p className="font-mono font-semibold text-emerald-700">
                          {loan.bookCopy.copyId}
                        </p>
                        <p className="font-medium text-slate-900">{loan.bookCopy.title}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-800">{loan.borrower.name}</p>
                        <p className="text-slate-500">{loan.borrower.matricNo}</p>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={loan.status} />
                        <p className="mt-1 text-slate-600">
                          {t("common.due")}: {fmtDate(loan.dueDate)}
                          {loan.overdueDays > 0 && (
                            <span className="ml-1 font-semibold text-rose-700">
                              ({t("common.daysOverdue", { n: loan.overdueDays })})
                            </span>
                          )}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        {loan.deposit ? (
                          <>
                            <p className="font-semibold text-slate-900">
                              {formatRM(loan.deposit.amountSen)}
                            </p>
                            <p className="font-mono text-[11px] text-slate-500">
                              {loan.deposit.referenceId}
                            </p>
                          </>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setInspectingLoan(loan);
                            setReturnNotes("");
                            setReturnPhotoUrl(FALLBACK_BOOK_IMAGE);
                          }}
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700"
                        >
                          {t("circ.inspectReturnBtn")}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* TAB 4: Overdue & 14-Day Escalation */}
      {tab === "overdue" && (
        <section className="space-y-4">
          <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                {t("circ.overdueTitle")}
              </h3>
              <p className="text-xs text-slate-500">{t("circ.overdueSub")}</p>
            </div>
            <button
              type="button"
              disabled={busyKey === "sync-overdue"}
              onClick={() => void handleSyncOverdue()}
              className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {t("circ.syncOverdueBtn")}
            </button>
          </div>

          <div className="rounded-xl border border-rose-300 bg-rose-50/50 p-5 space-y-3">
            <div className="flex items-center gap-2 text-rose-900">
              <ShieldAlert className="h-5 w-5 text-rose-600" />
              <h4 className="text-sm font-bold">
                {t("circ.escalationQueue")} ({escalationQueue.length})
              </h4>
            </div>
            {escalationQueue.length === 0 ? (
              <p className="text-xs text-rose-800/80">{t("circ.noEscalation")}</p>
            ) : (
              <div className="space-y-3">
                {escalationQueue.map((loan) => (
                  <div
                    key={loan.id}
                    className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-rose-700">
                          {loan.bookCopy.copyId}
                        </span>
                        <StatusBadge status={loan.status} />
                        <span className="rounded bg-rose-100 px-2 py-0.5 font-bold text-rose-800">
                          {t("common.daysOverdue", { n: loan.overdueDays })}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-slate-900">
                        {loan.bookCopy.title}
                      </p>
                      <p className="text-slate-600">
                        {t("common.borrower")}: <strong>{loan.borrower.name}</strong> ({loan.borrower.matricNo}) · {t("common.due")}: {fmtDate(loan.dueDate)} · {t("users.restrictedListLabel")}{" "}
                        <strong>{loan.borrower.isRestrictedList ? t("common.yes") : t("common.no")}</strong>
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={
                        busyKey === `escalate-${loan.id}` ||
                        (loan.status === "ESCALATED" && loan.borrower.isRestrictedList)
                      }
                      onClick={() => void handleEscalate(loan)}
                      className="shrink-0 rounded-lg bg-rose-600 px-3.5 py-2 font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                    >
                      {loan.status === "ESCALATED" && loan.borrower.isRestrictedList
                        ? t("circ.escalatedDone")
                        : t("circ.escalateBtn")}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <h4 className="text-sm font-semibold text-slate-900">
              {t("circ.allOverdue")} ({overdueLoans.length})
            </h4>
            {overdueLoans.length === 0 ? (
              <p className="text-xs text-slate-500">{t("circ.noOverdue")}</p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {overdueLoans.map((loan) => (
                  <div
                    key={loan.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                  >
                    <div>
                      <span className="font-mono font-semibold text-emerald-700">
                        {loan.bookCopy.copyId}
                      </span>{" "}
                      · <span className="font-medium text-slate-900">{loan.bookCopy.title}</span>
                      <p className="text-slate-500">
                        {loan.borrower.name} ({loan.borrower.matricNo}) · {t("common.due")} {fmtDate(loan.dueDate)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 font-semibold text-rose-700">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        {t("common.daysLate", { n: loan.overdueDays })}
                      </span>
                      <StatusBadge status={loan.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Side-by-Side Return Inspection Modal */}
      {inspectingLoan && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <p className="font-mono text-xs font-bold text-emerald-700">
                  {inspectingLoan.bookCopy.copyId} · {inspectingLoan.borrower.name} ({inspectingLoan.borrower.matricNo})
                </p>
                <h3 className="text-lg font-bold text-slate-900">
                  {t("circ.modalReturnTitle")} {inspectingLoan.bookCopy.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectingLoan(null)}
                aria-label={t("common.cancel")}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5 text-xs">
                <p className="font-semibold uppercase tracking-wide text-slate-500">
                  {t("circ.intakeCond")}
                </p>
                <BookCoverImage
                  src={inspectingLoan.bookCopy.conditionPhotoUrl}
                  alt={t("circ.intakeCond")}
                  className="aspect-[4/3] w-full rounded-lg border border-slate-200 bg-white object-cover"
                />
                <p className="rounded-lg bg-white p-2.5 text-slate-700 border border-slate-100">
                  {inspectingLoan.bookCopy.conditionNotes}
                </p>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-2.5 text-xs">
                <p className="font-semibold uppercase tracking-wide text-emerald-800">
                  {t("circ.returnCond")}
                </p>
                <BookCoverImage
                  src={returnPhotoUrl}
                  alt={t("circ.returnCond")}
                  className="aspect-[4/3] w-full rounded-lg border border-emerald-200 bg-white object-cover"
                />
                <label className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-100">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingPhoto ? t("sub.uploading") : t("circ.uploadReturnPhoto")}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleReturnPhotoUpload}
                    className="hidden"
                  />
                </label>
                <textarea
                  rows={3}
                  value={returnNotes}
                  onChange={(e) => setReturnNotes(e.target.value)}
                  placeholder={t("circ.returnNotesPlaceholder")}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setInspectingLoan(null)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {t("common.cancel")}
              </button>
              <button
                type="button"
                disabled={busyKey === `return-${inspectingLoan.id}` || uploadingPhoto}
                onClick={() => void submitReturn("DAMAGED_DISPUTED")}
                className="rounded-lg border border-orange-300 bg-orange-50 px-4 py-2 text-xs font-semibold text-orange-800 hover:bg-orange-100 disabled:opacity-50"
              >
                {t("circ.flagDisputeBtn")}
              </button>
              <button
                type="button"
                disabled={busyKey === `return-${inspectingLoan.id}` || uploadingPhoto}
                onClick={() => void submitReturn("OK")}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {t("circ.returnOkBtn")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
