"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { CampusVerifiedBadge } from "@/components/CampusVerifiedBadge";
import { CreditTierBadge } from "@/components/CreditTierBadge";
import { StatusBadge } from "@/components/StatusBadge";
import { CREDIT_SCORE_MAX, getCreditTierInfo } from "@/lib/credit";
import { useI18n } from "@/lib/i18n";

export interface AdminAppealRow {
  id: string;
  reason: string;
  status: string;
  adminNotes: string | null;
  createdAt: string;
  reviewedAt: string | null;
  user: {
    id: string;
    name: string;
    matricNo: string;
    email: string;
  };
}

export interface AdminStudentRow {
  id: string;
  name: string;
  matricNo: string;
  email: string;
  isCampusVerified: boolean;
  creditScore: number;
  noShowCount60d: number;
  restrictedUntil: string | null;
  isRestrictedList: boolean;
  restrictionReason: string | null;
  occupiedSlots: number;
  overdueCount: number;
  eligible: boolean;
}

export function AdminUsersClient({
  appeals,
  students,
}: {
  appeals: AdminAppealRow[];
  students: AdminStudentRow[];
}) {
  const router = useRouter();
  const { t, tStatus, tActionType, tError, fmtDate, fmtDateTime } = useI18n();
  const [appealNotes, setAppealNotes] = useState<Record<string, string>>({});
  const [restrictionReasons, setRestrictionReasons] = useState<Record<string, string>>({});
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  async function decideAppeal(
    appealId: string,
    decision: "APPROVED" | "REJECTED"
  ) {
    const notes =
      (appealNotes[appealId] ?? "").trim() ||
      (decision === "APPROVED"
        ? "Appeal accepted; borrowing restrictions cleared."
        : "Appeal declined after policy review.");
    setBusyKey(`appeal-${appealId}`);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/appeals/${appealId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          adminNotes: notes,
          resetNoShows: decision === "APPROVED",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: tError(data.error ?? "Failed to update appeal.") });
        return;
      }
      setFeedback({
        type: "ok",
        text: `${tStatus(decision)} · ${tActionType(decision === "APPROVED" ? "APPEAL_APPROVED" : "APPEAL_REJECTED")}`,
      });
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: tError("Network error") });
    } finally {
      setBusyKey(null);
    }
  }

  async function runRestrictionAction(
    studentId: string,
    action:
      | "INCREMENT_NO_SHOW"
      | "RESET_NO_SHOW"
      | "APPLY_7D_RESTRICTION"
      | "CLEAR_RESTRICTION"
      | "SET_RESTRICTED_LIST",
    extra?: { isRestrictedList?: boolean }
  ) {
    const reason = (restrictionReasons[studentId] ?? "").trim();
    setBusyKey(`${studentId}-${action}`);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/users/${studentId}/restriction`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, reason: reason || undefined, ...extra }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: tError(data.error ?? "Action failed.") });
        return;
      }
      const actionMap: Record<string, string> = {
        INCREMENT_NO_SHOW: "USER_NOSHOW_RECORDED",
        RESET_NO_SHOW: "USER_NOSHOW_RESET",
        APPLY_7D_RESTRICTION: "USER_RESTRICTED_7D",
        CLEAR_RESTRICTION: "USER_RESTRICTION_CLEARED",
        SET_RESTRICTED_LIST: "USER_RESTRICTED_LIST_UPDATED",
      };
      setFeedback({
        type: "ok",
        text: tActionType(actionMap[action] ?? action),
      });
      setRestrictionReasons((prev) => ({ ...prev, [studentId]: "" }));
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: tError("Network error") });
    } finally {
      setBusyKey(null);
    }
  }

  const pendingAppeals = appeals.filter((a) => a.status === "PENDING");
  const reviewedAppeals = appeals.filter((a) => a.status !== "PENDING");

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

      {/* Pending Appeals */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              {t("users.pendingAppeals")} ({pendingAppeals.length})
            </h3>
            <p className="text-xs text-slate-500">{t("users.pendingAppealsSub")}</p>
          </div>
          <StatusBadge status="PENDING" />
        </div>

        {pendingAppeals.length === 0 ? (
          <p className="mt-4 text-xs text-slate-500">{t("users.noPendingAppeals")}</p>
        ) : (
          <div className="mt-4 space-y-4">
            {pendingAppeals.map((appeal) => (
              <div
                key={appeal.id}
                className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {appeal.user.name}{" "}
                      <span className="font-mono text-xs text-slate-500">
                        ({appeal.user.matricNo})
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {fmtDateTime(appeal.createdAt)} · {appeal.user.email}
                    </p>
                  </div>
                  <StatusBadge status={appeal.status} />
                </div>

                <p className="rounded-lg border border-amber-100 bg-white p-3 text-xs leading-relaxed text-slate-700">
                  {appeal.reason}
                </p>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <input
                    type="text"
                    placeholder={t("users.adminNotesPlaceholder")}
                    value={appealNotes[appeal.id] ?? ""}
                    onChange={(e) =>
                      setAppealNotes((prev) => ({
                        ...prev,
                        [appeal.id]: e.target.value,
                      }))
                    }
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs focus:border-emerald-500 focus:outline-none"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={busyKey === `appeal-${appeal.id}`}
                      onClick={() => void decideAppeal(appeal.id, "APPROVED")}
                      className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      {t("users.approveClear")}
                    </button>
                    <button
                      type="button"
                      disabled={busyKey === `appeal-${appeal.id}`}
                      onClick={() => void decideAppeal(appeal.id, "REJECTED")}
                      className="rounded-lg border border-rose-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                    >
                      {t("users.reject")}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Student Restriction Management */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="text-base font-semibold text-slate-900">
            {t("users.tableTitle")} ({students.length})
          </h3>
          <p className="text-xs text-slate-500">{t("users.tableSub")}</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-max text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="whitespace-nowrap px-5 py-3">{t("users.colStudent")}</th>
                <th className="whitespace-nowrap px-4 py-3">{t("credit.colScoreTier")}</th>
                <th className="whitespace-nowrap px-4 py-3">{t("users.colEligibility")}</th>
                <th className="whitespace-nowrap px-4 py-3">{t("users.colNoShows")}</th>
                <th className="whitespace-nowrap px-4 py-3">{t("users.colRestriction")}</th>
                <th className="min-w-[230px] whitespace-nowrap px-5 py-3">{t("common.actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((s) => {
                const tempActive = Boolean(
                  s.restrictedUntil &&
                    new Date(s.restrictedUntil).getTime() > Date.now()
                );

                return (
                  <tr key={s.id} className="align-top hover:bg-slate-50/60">
                    <td className="px-5 py-3.5 space-y-1">
                      <p className="font-semibold text-slate-900">{s.name}</p>
                      <p className="font-mono text-[11px] text-slate-500">
                        {s.matricNo} · {s.email}
                      </p>
                      <CampusVerifiedBadge verified={s.isCampusVerified} compact />
                    </td>
                    <td className="px-4 py-3.5 space-y-1">
                      <p className="text-sm font-bold tabular-nums text-slate-900">
                        {s.creditScore}
                        <span className="text-[11px] font-medium text-slate-400">
                          /{CREDIT_SCORE_MAX}
                        </span>
                      </p>
                      <CreditTierBadge score={s.creditScore} showDiscount />
                      {getCreditTierInfo(s.creditScore).highValueBlocked && (
                        <p className="text-[10px] font-semibold text-rose-700">
                          &gt; RM 100.00
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1.5">
                        {s.eligible ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-800">
                            <ShieldCheck className="h-3 w-3" /> {t("users.eligibleBadge")}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 font-semibold text-rose-800">
                            <ShieldAlert className="h-3 w-3" /> {t("users.blockedBadge")}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-slate-600">
                        {t("res.slots")}: <span className="font-semibold">{s.occupiedSlots} / 2</span>
                        {s.overdueCount > 0 && (
                          <span className="ml-1.5 text-rose-700 font-semibold">
                            ({tStatus("OVERDUE")}: {s.overdueCount})
                          </span>
                        )}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <p className="text-sm font-bold text-slate-900">
                        {s.noShowCount60d}
                      </p>
                      <div className="mt-1.5 flex items-center gap-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          disabled={busyKey === `${s.id}-INCREMENT_NO_SHOW`}
                          onClick={() =>
                            void runRestrictionAction(s.id, "INCREMENT_NO_SHOW")
                          }
                          className="shrink-0 whitespace-nowrap rounded border border-slate-200 bg-white px-2 py-0.5 font-medium text-slate-700 hover:bg-slate-100"
                        >
                          {t("users.addNoShow")}
                        </button>
                        {s.noShowCount60d > 0 && (
                          <button
                            type="button"
                            disabled={busyKey === `${s.id}-RESET_NO_SHOW`}
                            onClick={() =>
                              void runRestrictionAction(s.id, "RESET_NO_SHOW")
                            }
                            className="shrink-0 whitespace-nowrap rounded border border-slate-200 bg-white px-2 py-0.5 font-medium text-slate-500 hover:bg-slate-100"
                          >
                            {t("users.resetNoShow")}
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="max-w-[240px] whitespace-normal px-4 py-3.5 space-y-1">
                      <p>
                        {t("users.temp7d")}{" "}
                        <span className="font-semibold text-slate-800">
                          {tempActive
                            ? t("acc.activeUntil", { date: fmtDate(s.restrictedUntil) })
                            : t("common.none")}
                        </span>
                      </p>
                      <p>
                        {t("users.restrictedListLabel")}{" "}
                        <span
                          className={`font-semibold ${
                            s.isRestrictedList ? "text-rose-700" : "text-slate-600"
                          }`}
                        >
                          {s.isRestrictedList ? t("users.yesInternal") : t("common.no")}
                        </span>
                      </p>
                      {s.restrictionReason && (
                        <p className="text-[11px] text-slate-500">
                          {s.restrictionReason}
                        </p>
                      )}
                    </td>
                    <td className="min-w-[230px] px-5 py-3.5 space-y-2">
                      <input
                        type="text"
                        placeholder={t("users.reasonPlaceholder")}
                        value={restrictionReasons[s.id] ?? ""}
                        onChange={(e) =>
                          setRestrictionReasons((prev) => ({
                            ...prev,
                            [s.id]: e.target.value,
                          }))
                        }
                        className="w-full min-w-[200px] rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs focus:border-emerald-500 focus:outline-none"
                      />
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          disabled={
                            s.noShowCount60d < 2 ||
                            busyKey === `${s.id}-APPLY_7D_RESTRICTION`
                          }
                          title={
                            s.noShowCount60d < 2
                              ? t("users.apply7dTitle")
                              : t("users.apply7d")
                          }
                          onClick={() =>
                            void runRestrictionAction(s.id, "APPLY_7D_RESTRICTION")
                          }
                          className="shrink-0 whitespace-nowrap rounded-md bg-amber-600 px-2.5 py-1 font-semibold text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {t("users.apply7d")}
                        </button>

                        {tempActive && (
                          <button
                            type="button"
                            disabled={busyKey === `${s.id}-CLEAR_RESTRICTION`}
                            onClick={() =>
                              void runRestrictionAction(s.id, "CLEAR_RESTRICTION")
                            }
                            className="shrink-0 whitespace-nowrap rounded-md border border-emerald-300 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-800 hover:bg-emerald-100"
                          >
                            {t("users.clear7d")}
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={busyKey === `${s.id}-SET_RESTRICTED_LIST`}
                          onClick={() =>
                            void runRestrictionAction(s.id, "SET_RESTRICTED_LIST", {
                              isRestrictedList: !s.isRestrictedList,
                            })
                          }
                          className={`shrink-0 whitespace-nowrap rounded-md border px-2.5 py-1 font-semibold ${
                            s.isRestrictedList
                              ? "border-emerald-300 bg-white text-emerald-700 hover:bg-emerald-50"
                              : "border-rose-300 bg-white text-rose-700 hover:bg-rose-50"
                          }`}
                        >
                          {s.isRestrictedList
                            ? t("users.removeRestrictedList")
                            : t("users.addRestrictedList")}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Reviewed Appeals History */}
      {reviewedAppeals.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-base font-semibold text-slate-900">
            {t("users.reviewedHistory")} ({reviewedAppeals.length})
          </h3>
          <div className="mt-3 divide-y divide-slate-100">
            {reviewedAppeals.map((a) => (
              <div key={a.id} className="py-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">
                    {a.user.name} ({a.user.matricNo})
                  </span>
                  <StatusBadge status={a.status} />
                </div>
                <p className="mt-1 text-slate-600">{a.reason}</p>
                {a.adminNotes && (
                  <p className="mt-1 text-slate-500">
                    {t("acc.adminNote")} {a.adminNotes} · {fmtDateTime(a.reviewedAt)}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
