"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  BookmarkPlus,
  CheckCircle2,
  ShieldAlert,
} from "lucide-react";
import { formatRM } from "@/lib/format";
import { calculateDiscountedDeposit } from "@/lib/credit";
import { useI18n } from "@/lib/i18n";

export interface ReserveEligibilitySummary {
  eligible: boolean;
  creditScore: number;
  occupiedSlots: number;
  maxSlots: number;
  reasons: { code: string; message: string }[];
}

export function ReserveBookCard({
  book,
  currentUserId,
  currentUserRole,
  eligibility,
}: {
  book: {
    id: string;
    copyId: string;
    title: string;
    status: string;
    ownerId: string;
    approvedValueSen: number;
    shelfLocation: string | null;
  };
  currentUserId: string | null;
  currentUserRole: "STUDENT" | "ADMIN" | null;
  eligibility: ReserveEligibilitySummary | null;
}) {
  const router = useRouter();
  const { t, tStatus, tReason, tError, fmtDate } = useI18n();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{
    copyId: string;
    pickupDeadline: string;
    depositRef: string;
    amountSen: number;
    baseValueSen: number;
    discountPercent: number;
  } | null>(null);

  const depositCalc = eligibility
    ? calculateDiscountedDeposit(book.approvedValueSen, eligibility.creditScore)
    : null;

  async function handleReserve() {
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/loans/reserve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookCopyId: book.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(tError(data.error ?? "Unable to reserve this book."));
        return;
      }
      setSuccess({
        copyId: data.copyId,
        pickupDeadline: data.loan.pickupDeadline,
        depositRef: data.deposit.referenceId,
        amountSen: data.deposit.amountSen,
        baseValueSen: data.deposit.baseValueSen ?? book.approvedValueSen,
        discountPercent: data.deposit.discountPercent ?? 0,
      });
      router.refresh();
    } catch {
      setError(tError("Network error"));
    } finally {
      setSubmitting(false);
    }
  }

  if (success) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 shadow-xs space-y-3">
        <div className="flex items-start gap-2.5">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          <div>
            <h3 className="text-sm font-bold text-emerald-900">
              {t("res.confirmedTitle")} ({success.copyId})
            </h3>
            <p className="mt-1 text-xs text-emerald-800">
              {t("res.confirmedPickup", {
                shelf: book.shelfLocation ?? t("common.unassigned"),
                date: fmtDate(success.pickupDeadline),
              })}
            </p>
            <p className="mt-1 text-xs text-emerald-900">
              {t("res.confirmedDeposit", {
                ref: success.depositRef,
                amount: `${formatRM(success.amountSen)}${success.discountPercent > 0 ? ` (-${success.discountPercent}% vs ${formatRM(success.baseValueSen)})` : ""}`,
              })}
            </p>
            <p className="mt-1 text-[11px] text-emerald-800/90">
              {t("credit.liabilityNote")}
            </p>
            <p className="mt-1 text-[11px] text-emerald-700">
              {t("res.confirmedNoRenew")}
            </p>
          </div>
        </div>
        <Link
          href="/my-loans"
          className="inline-flex items-center rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
        >
          {t("res.viewMyLoans")}
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900">
          {t("res.title")}
        </h3>
        {eligibility && (
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
            {t("res.slots")}: {eligibility.occupiedSlots} / {eligibility.maxSlots}
          </span>
        )}
      </div>

      {!currentUserId && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-600">
            {t("res.signInPrompt", { amount: formatRM(book.approvedValueSen) })}
          </p>
          <Link
            href={`/login?next=/catalogue/${book.id}`}
            className="inline-flex shrink-0 items-center justify-center rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            {t("res.signInToReserve")}
          </Link>
        </div>
      )}

      {currentUserRole === "ADMIN" && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-600">
            {t("res.adminNotice")}
          </p>
          <Link
            href="/admin/circulation"
            className="inline-flex shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            {t("res.openCirculation")}
          </Link>
        </div>
      )}

      {currentUserRole === "STUDENT" && eligibility && (
        <div className="space-y-3">
          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {book.ownerId === currentUserId ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
              {t("res.ownerNotice")}{" "}
              <Link href="/my-books" className="font-semibold text-emerald-700 hover:underline">
                {t("nav.myBooks")}
              </Link>
            </div>
          ) : book.status !== "AVAILABLE" ? (
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>
                {t("res.unavailableNotice", { status: tStatus(book.status) })}
              </span>
            </div>
          ) : !eligibility.eligible ? (
            <div className="space-y-2 rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-900">
              <div className="flex items-center gap-2 font-semibold">
                <ShieldAlert className="h-4 w-4 text-rose-600" />
                {t("res.blockedTitle")} ({eligibility.occupiedSlots} / {eligibility.maxSlots})
              </div>
              {eligibility.reasons.map((r) => (
                <p key={r.code} className="text-[11px]">
                  • {tReason(r.code, r.message)}
                </p>
              ))}
              <Link
                href="/account"
                className="inline-flex text-[11px] font-semibold text-rose-800 underline"
              >
                {t("res.reviewAppealLink")}
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-900">
                <p className="font-semibold">
                  {t("res.eligibleTitle")} ({eligibility.occupiedSlots} / {eligibility.maxSlots} {t("res.slots")})
                </p>
                <ul className="mt-1 space-y-0.5 text-[11px] text-emerald-800">
                  <li>• {t("res.rulePickup")}</li>
                  <li>
                    •{" "}
                    {t("res.ruleDeposit", {
                      amount: depositCalc
                        ? `${formatRM(depositCalc.amountSen)}${depositCalc.discountPercent > 0 ? ` (-${depositCalc.discountPercent}% vs ${formatRM(depositCalc.baseValueSen)})` : ""}`
                        : formatRM(book.approvedValueSen),
                    })}
                  </li>
                  <li>• {t("res.ruleNoRenew")}</li>
                </ul>
                <p className="mt-1.5 text-[11px] text-emerald-900/80 border-t border-emerald-200/70 pt-1.5">
                  {t("credit.liabilityNote")}
                </p>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={handleReserve}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60 sm:w-auto"
              >
                <BookmarkPlus className="h-4 w-4" />
                {submitting
                  ? t("res.reserving")
                  : `${t("res.reserveBtn")} (${formatRM(depositCalc ? depositCalc.amountSen : book.approvedValueSen)})`}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
