"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Calculator,
  CheckCircle2,
  History,
  Save,
  X,
} from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import { useI18n } from "@/lib/i18n";
import { formatRM } from "@/lib/format";
import {
  calculateSuggestedValueSen,
  CONDITION_DEPRECIATION_RATE,
  CONDITION_GRADES,
  type ConditionGradeValue,
} from "@/lib/credit";

export interface InventoryCopyRow {
  id: string;
  copyId: string;
  title: string;
  author: string;
  category: string;
  originalRetailPriceSen: number;
  conditionGrade: ConditionGradeValue;
  approvedValueSen: number;
  lengthCm: number;
  widthCm: number;
  thicknessCm: number;
  conditionNotes: string;
  shelfLocation: string | null;
  status: string;
  createdAt: string;
  owner: { name: string; matricNo: string };
}

interface CopyHistoryPayload {
  book: {
    copyId: string;
    title: string;
    conditionNotes: string;
    loans: {
      id: string;
      status: string;
      reservedAt: string;
      dueDate: string | null;
      returnedAt: string | null;
      borrower: { name: string; matricNo: string };
      deposit: { referenceId: string; amountSen: number; status: string } | null;
    }[];
  };
  auditLogs: {
    id: string;
    actionType: string;
    summary: string;
    createdAt: string;
    actor: { name: string; role: string } | null;
  }[];
}

export function AdminInventoryClient({
  pendingCopies,
  allCopies,
  suggestedNextCopyId,
}: {
  pendingCopies: InventoryCopyRow[];
  allCopies: InventoryCopyRow[];
  suggestedNextCopyId: string;
}) {
  const router = useRouter();
  const { t, tCategory, tConditionGrade, tStatus, tActionType, tError, fmtDate, fmtDateTime } = useI18n();
  const [approveForms, setApproveForms] = useState<
    Record<
      string,
      {
        copyId: string;
        retailPriceRM: string;
        conditionGrade: ConditionGradeValue;
        valueRM: string;
        shelfLocation: string;
      }
    >
  >(() =>
    Object.fromEntries(
      pendingCopies.map((c, idx) => {
        const match = suggestedNextCopyId.match(/^CBS-(\d{4})-(\d+)$/);
        const year = match ? match[1] : String(new Date().getFullYear());
        const baseSeq = match ? Number.parseInt(match[2], 10) : 13;
        const autoId = c.copyId.startsWith("CBS-")
          ? c.copyId
          : `CBS-${year}-${String(baseSeq + idx).padStart(4, "0")}`;
        return [
          c.id,
          {
            copyId: autoId,
            retailPriceRM: (c.originalRetailPriceSen / 100).toFixed(2),
            conditionGrade: c.conditionGrade,
            valueRM: (c.approvedValueSen / 100).toFixed(2),
            shelfLocation: c.shelfLocation ?? "Rack C - Shelf 2",
          },
        ];
      })
    )
  );
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({});
  const [shelfEdits, setShelfEdits] = useState<Record<string, string>>(() =>
    Object.fromEntries(allCopies.map((c) => [c.id, c.shelfLocation ?? ""]))
  );
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);
  const [historyData, setHistoryData] = useState<CopyHistoryPayload | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);

  async function handleApprove(copy: InventoryCopyRow) {
    const form = approveForms[copy.id] ?? {
      copyId: suggestedNextCopyId,
      retailPriceRM: (copy.originalRetailPriceSen / 100).toFixed(2),
      conditionGrade: copy.conditionGrade,
      valueRM: (copy.approvedValueSen / 100).toFixed(2),
      shelfLocation: "Rack C - Shelf 2",
    };
    const originalRetailPriceSen = Math.round(
      Number.parseFloat(form.retailPriceRM) * 100
    );
    const approvedValueSen = Math.round(Number.parseFloat(form.valueRM) * 100);
    if (!Number.isFinite(originalRetailPriceSen) || originalRetailPriceSen < 100) {
      setFeedback({ type: "error", text: t("val.errMinRetail") });
      return;
    }
    if (!Number.isFinite(approvedValueSen) || approvedValueSen < 100) {
      setFeedback({ type: "error", text: t("sub.errMinVal") });
      return;
    }
    if (approvedValueSen > originalRetailPriceSen) {
      setFeedback({ type: "error", text: t("sub.errMaxVal") });
      return;
    }

    setBusyKey(`approve-${copy.id}`);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/inventory/${copy.id}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          copyId: form.copyId.trim(),
          originalRetailPriceSen,
          conditionGrade: form.conditionGrade,
          approvedValueSen,
          shelfLocation: form.shelfLocation.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: tError(data.error ?? "Approval failed.") });
        return;
      }
      setFeedback({
        type: "ok",
        text: `${tActionType("COPY_INTAKE_APPROVED")}: ${data.book.copyId} (${data.book.shelfLocation})`,
      });
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: tError("Network error") });
    } finally {
      setBusyKey(null);
    }
  }

  async function handleReject(copy: InventoryCopyRow) {
    const reason = (rejectReasons[copy.id] ?? "").trim();
    if (reason.length < 5) {
      setFeedback({ type: "error", text: tError("rejection reason") });
      return;
    }
    setBusyKey(`reject-${copy.id}`);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/inventory/${copy.id}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: tError(data.error ?? "Rejection failed.") });
        return;
      }
      setFeedback({
        type: "ok",
        text: `${tActionType("COPY_INTAKE_REJECTED")}: ${copy.title}`,
      });
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: tError("Network error") });
    } finally {
      setBusyKey(null);
    }
  }

  async function handleShelfSave(copyId: string) {
    const nextShelf = (shelfEdits[copyId] ?? "").trim();
    if (nextShelf.length < 3) {
      setFeedback({ type: "error", text: tError("Shelf location must be at least") });
      return;
    }
    setBusyKey(`shelf-${copyId}`);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/inventory/${copyId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shelfLocation: nextShelf }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: tError(data.error ?? "Shelf update failed.") });
        return;
      }
      setFeedback({
        type: "ok",
        text: `${tActionType("COPY_SHELF_UPDATED")}: ${data.book.copyId} → ${data.book.shelfLocation}`,
      });
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: tError("Network error") });
    } finally {
      setBusyKey(null);
    }
  }

  async function openHistory(copyId: string) {
    setHistoryLoading(true);
    setHistoryData(null);
    try {
      const res = await fetch(`/api/admin/inventory/${copyId}`);
      if (res.ok) {
        const data = await res.json();
        setHistoryData(data);
      }
    } finally {
      setHistoryLoading(false);
    }
  }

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

      {/* Pending Inspection Intake Queue */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              {t("inv.pendingQueue")} ({pendingCopies.length})
            </h3>
            <p className="text-xs text-slate-500">{t("inv.pendingQueueSub")}</p>
          </div>
          <StatusBadge status="PENDING_INSPECTION" />
        </div>

        {pendingCopies.length === 0 ? (
          <p className="mt-4 text-xs text-slate-500">{t("inv.allInspected")}</p>
        ) : (
          <div className="mt-4 space-y-4">
            {pendingCopies.map((copy) => {
              const form = approveForms[copy.id] ?? {
                copyId: suggestedNextCopyId,
                retailPriceRM: (copy.originalRetailPriceSen / 100).toFixed(2),
                conditionGrade: copy.conditionGrade,
                valueRM: (copy.approvedValueSen / 100).toFixed(2),
                shelfLocation: "Rack C - Shelf 2",
              };
              const retailSen = Number.isFinite(Number.parseFloat(form.retailPriceRM))
                ? Math.round(Number.parseFloat(form.retailPriceRM) * 100)
                : 0;
              const approvedSen = Number.isFinite(Number.parseFloat(form.valueRM))
                ? Math.round(Number.parseFloat(form.valueRM) * 100)
                : 0;
              const suggestedSen = calculateSuggestedValueSen(
                retailSen,
                form.conditionGrade
              );
              const exceedsRetail = retailSen > 0 && approvedSen > retailSen;

              return (
                <div
                  key={copy.id}
                  className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-[11px] font-semibold text-amber-800">
                        {t("common.copyId")}: {copy.copyId}
                      </p>
                      <h4 className="text-sm font-bold text-slate-900">
                        {copy.title}
                      </h4>
                      <p className="text-xs text-slate-600">
                        {copy.author} · {tCategory(copy.category)} · {copy.lengthCm}×{copy.widthCm}×{copy.thicknessCm} cm
                      </p>
                      <p className="mt-1 text-xs text-slate-700">
                        {t("cat.conditionNotes")}: {copy.conditionNotes}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {t("common.owner")}: {copy.owner.name} ({copy.owner.matricNo}) · {fmtDate(copy.createdAt)}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-slate-900 border border-amber-200">
                        {t("val.approvedShort")}: {formatRM(copy.approvedValueSen)}
                      </span>
                      <span className="text-[11px] text-slate-600">
                        {t("val.retailShort")}: {formatRM(copy.originalRetailPriceSen)} · {tConditionGrade(copy.conditionGrade)}
                      </span>
                    </div>
                  </div>

                  {/* Live Suggested Replacement Value Calculator */}
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs">
                    <div className="flex items-center gap-2 text-emerald-900">
                      <Calculator className="h-4 w-4 shrink-0 text-emerald-700" />
                      <span>
                        <strong>{t("val.calcTitle")}:</strong>{" "}
                        {t("val.suggestedLabel")}{" "}
                        <strong className="tabular-nums text-emerald-800">
                          {formatRM(suggestedSen)}
                        </strong>{" "}
                        <span className="font-mono text-[11px] text-emerald-800/80">
                          ({formatRM(retailSen)} ×{" "}
                          {Math.round(CONDITION_DEPRECIATION_RATE[form.conditionGrade] * 100)}%)
                        </span>
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={suggestedSen <= 0}
                      onClick={() =>
                        setApproveForms((prev) => ({
                          ...prev,
                          [copy.id]: {
                            ...form,
                            valueRM: (suggestedSen / 100).toFixed(2),
                          },
                        }))
                      }
                      className="rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      {t("val.applySuggested")}
                    </button>
                  </div>

                  <div className="grid gap-3 md:grid-cols-6">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700">
                        {t("inv.assignCopyId")}
                      </label>
                      <input
                        type="text"
                        value={form.copyId}
                        onChange={(e) =>
                          setApproveForms((prev) => ({
                            ...prev,
                            [copy.id]: { ...form, copyId: e.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700">
                        {t("val.retailPrice")}
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="1"
                        value={form.retailPriceRM}
                        onChange={(e) =>
                          setApproveForms((prev) => ({
                            ...prev,
                            [copy.id]: { ...form, retailPriceRM: e.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700">
                        {t("val.conditionGrade")}
                      </label>
                      <select
                        value={form.conditionGrade}
                        onChange={(e) =>
                          setApproveForms((prev) => ({
                            ...prev,
                            [copy.id]: {
                              ...form,
                              conditionGrade: e.target.value as ConditionGradeValue,
                            },
                          }))
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
                      >
                        {CONDITION_GRADES.map((grade) => (
                          <option key={grade} value={grade}>
                            {tConditionGrade(grade)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700">
                        {t("inv.confirmValue")}
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="1"
                        max={retailSen > 0 ? (retailSen / 100).toFixed(2) : undefined}
                        value={form.valueRM}
                        onChange={(e) =>
                          setApproveForms((prev) => ({
                            ...prev,
                            [copy.id]: { ...form, valueRM: e.target.value },
                          }))
                        }
                        className={`mt-1 w-full rounded-lg border bg-white px-2.5 py-1.5 text-xs ${
                          exceedsRetail ? "border-rose-400" : "border-slate-300"
                        }`}
                      />
                      {exceedsRetail && (
                        <p className="mt-0.5 text-[10px] font-semibold text-rose-700">
                          {t("val.exceedsRetailWarn")}
                        </p>
                      )}
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700">
                        {t("cat.shelfLocation")}
                      </label>
                      <input
                        type="text"
                        value={form.shelfLocation}
                        onChange={(e) =>
                          setApproveForms((prev) => ({
                            ...prev,
                            [copy.id]: { ...form, shelfLocation: e.target.value },
                          }))
                        }
                        placeholder="Rack C - Shelf 2"
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div className="flex items-end">
                      <button
                        type="button"
                        disabled={busyKey === `approve-${copy.id}` || exceedsRetail}
                        onClick={() => void handleApprove(copy)}
                        className="w-full rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        {t("inv.approveBtn")}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 border-t border-amber-200/70 pt-3 sm:flex-row">
                    <input
                      type="text"
                      placeholder={t("inv.rejectPlaceholder")}
                      value={rejectReasons[copy.id] ?? ""}
                      onChange={(e) =>
                        setRejectReasons((prev) => ({
                          ...prev,
                          [copy.id]: e.target.value,
                        }))
                      }
                      className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      disabled={busyKey === `reject-${copy.id}`}
                      onClick={() => void handleReject(copy)}
                      className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                    >
                      {t("inv.rejectBtn")}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Full Inventory Table with Shelf Edit & History */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="text-base font-semibold text-slate-900">
            {t("inv.allCopies")} ({allCopies.length})
          </h3>
          <p className="text-xs text-slate-500">{t("inv.allCopiesSub")}</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">{t("home.colCopyBook")}</th>
                <th className="px-4 py-3">{t("common.status")}</th>
                <th className="px-4 py-3">{t("common.value")}</th>
                <th className="px-4 py-3">{t("cat.shelfLocation")}</th>
                <th className="px-5 py-3 text-right">{t("inv.colHistory")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {allCopies.map((copy) => (
                <tr key={copy.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3">
                    <Link
                      href={`/catalogue/${copy.id}`}
                      className="font-mono font-semibold text-emerald-700 hover:underline"
                    >
                      {copy.copyId}
                    </Link>
                    <p className="font-medium text-slate-900">{copy.title}</p>
                    <p className="text-[11px] text-slate-500">
                      {t("common.owner")}: {copy.owner.name} ({copy.owner.matricNo})
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={copy.status} />
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold tabular-nums text-slate-900">
                      {formatRM(copy.approvedValueSen)}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {t("val.retailShort")}: {formatRM(copy.originalRetailPriceSen)}
                    </p>
                    <p className="text-[10px] text-teal-700 font-medium">
                      {tConditionGrade(copy.conditionGrade)}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={shelfEdits[copy.id] ?? ""}
                        onChange={(e) =>
                          setShelfEdits((prev) => ({
                            ...prev,
                            [copy.id]: e.target.value,
                          }))
                        }
                        placeholder="Rack A - Shelf 1"
                        className="w-40 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
                      />
                      <button
                        type="button"
                        disabled={busyKey === `shelf-${copy.id}`}
                        onClick={() => void handleShelfSave(copy.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-emerald-300 bg-emerald-50 px-2 py-1 font-semibold text-emerald-800 hover:bg-emerald-100"
                      >
                        <Save className="h-3 w-3" />
                        {t("common.save")}
                      </button>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => void openHistory(copy.id)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <History className="h-3 w-3" />
                      {t("inv.inspectBtn")}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Copy History Modal */}
      {(historyLoading || historyData) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3">
              <div>
                <p className="font-mono text-xs font-bold text-emerald-700">
                  {historyData?.book.copyId ?? t("common.loading")}
                </p>
                <h3 className="text-lg font-bold text-slate-900">
                  {historyData?.book.title ?? t("common.loading")}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setHistoryData(null)}
                aria-label={t("common.cancel")}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {historyLoading ? (
              <p className="py-8 text-center text-xs text-slate-500">
                {t("common.loading")}
              </p>
            ) : (
              historyData && (
                <div className="mt-4 space-y-5 text-xs">
                  <div>
                    <h4 className="font-semibold text-slate-900">
                      {t("inv.loanHistory")} ({historyData.book.loans.length})
                    </h4>
                    {historyData.book.loans.length === 0 ? (
                      <p className="mt-1 text-slate-500">{t("inv.noLoans")}</p>
                    ) : (
                      <div className="mt-2 space-y-2">
                        {historyData.book.loans.map((l) => (
                          <div key={l.id} className="rounded-lg border border-slate-200 p-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-slate-800">
                                {l.borrower.name} ({l.borrower.matricNo})
                              </span>
                              <StatusBadge status={l.status} />
                            </div>
                            <p className="mt-1 text-slate-500">
                              {t("common.reserved")}: {fmtDate(l.reservedAt)} · {t("common.due")}:{" "}
                              {fmtDate(l.dueDate)} · {t("common.returned")}: {fmtDate(l.returnedAt)}
                            </p>
                            {l.deposit && (
                              <p className="mt-0.5 text-slate-600">
                                {t("common.deposit")}: {l.deposit.referenceId} ({formatRM(l.deposit.amountSen)} · {tStatus(l.deposit.status)})
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <h4 className="font-semibold text-slate-900">
                      {t("inv.auditEntries")} ({historyData.auditLogs.length})
                    </h4>
                    {historyData.auditLogs.length === 0 ? (
                      <p className="mt-1 text-slate-500">{t("inv.noAudit")}</p>
                    ) : (
                      <div className="mt-2 space-y-2">
                        {historyData.auditLogs.map((log) => (
                          <div key={log.id} className="rounded-lg bg-slate-50 p-2.5">
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-emerald-700">
                                {tActionType(log.actionType)}
                              </span>
                              <span className="text-[11px] text-slate-400">
                                {fmtDateTime(log.createdAt)}
                              </span>
                            </div>
                            <p className="mt-0.5 text-slate-700">{log.summary}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}
