"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  FlaskConical,
  RotateCcw,
  Timer,
  TimerOff,
  Trash2,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";

export interface DemoReservedLoanOption {
  id: string;
  copyId: string;
  title: string;
  borrowerLabel: string;
  pickupDeadline: string;
}

export interface DemoActiveLoanOption {
  id: string;
  copyId: string;
  title: string;
  borrowerLabel: string;
  dueDate: string | null;
}

export interface DemoAvailableBookOption {
  id: string;
  copyId: string;
  title: string;
  ownerLabel: string;
  lastLoanedAt: string | null;
}

export function AdminDemoToolsClient({
  reservedLoans,
  onLoanRecords,
  availableBooks,
}: {
  reservedLoans: DemoReservedLoanOption[];
  onLoanRecords: DemoActiveLoanOption[];
  availableBooks: DemoAvailableBookOption[];
}) {
  const router = useRouter();
  const { t, tActionType, tError, fmtDate } = useI18n();
  const [selectedReservedId, setSelectedReservedId] = useState(
    reservedLoans[0]?.id ?? ""
  );
  const [selectedOnLoanId, setSelectedOnLoanId] = useState(
    onLoanRecords[0]?.id ?? ""
  );
  const [selectedAvailableId, setSelectedAvailableId] = useState(
    availableBooks[0]?.id ?? ""
  );
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    setSelectedReservedId((prev) =>
      reservedLoans.some((item) => item.id === prev)
        ? prev
        : reservedLoans[0]?.id ?? ""
    );
  }, [reservedLoans]);

  useEffect(() => {
    setSelectedOnLoanId((prev) =>
      onLoanRecords.some((item) => item.id === prev)
        ? prev
        : onLoanRecords[0]?.id ?? ""
    );
  }, [onLoanRecords]);

  useEffect(() => {
    setSelectedAvailableId((prev) =>
      availableBooks.some((item) => item.id === prev)
        ? prev
        : availableBooks[0]?.id ?? ""
    );
  }, [availableBooks]);

  async function handleClearEmpty() {
    if (!window.confirm(t("demo.clearConfirm"))) {
      return;
    }
    setBusyKey("clear");
    setFeedback(null);
    try {
      const res = await fetch("/api/demo/clear-empty", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: tError(data.error ?? "Unable to clear database to empty state."),
        });
        return;
      }
      setFeedback({ type: "ok", text: t("demo.clearSuccess") });
      window.dispatchEvent(new Event("campusbookshare:unread-updated"));
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: tError("Network error") });
    } finally {
      setBusyKey(null);
    }
  }

  async function handleReset() {
    if (!window.confirm(t("demo.resetConfirm"))) {
      return;
    }
    setBusyKey("reset");
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/demo/reset", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: tError(
            data.error ?? "Unable to reset database to clean seed state."
          ),
        });
        return;
      }
      setFeedback({
        type: "ok",
        text: t("demo.loadSuccess", {
          users: data.summary.users,
          books: data.summary.bookCopies,
          loans: data.summary.loans,
          deposits: data.summary.deposits,
        }),
      });
      window.dispatchEvent(new Event("campusbookshare:unread-updated"));
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: tError("Network error") });
    } finally {
      setBusyKey(null);
    }
  }

  async function handleSimulatePickupTimeout() {
    if (!selectedReservedId) return;
    setBusyKey("timeout");
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/demo/simulate-pickup-timeout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loanId: selectedReservedId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: tError(data.error ?? "Simulation failed.") });
        return;
      }
      setFeedback({ type: "ok", text: tActionType("DEMO_SIMULATE_PICKUP_TIMEOUT") });
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: tError("Network error") });
    } finally {
      setBusyKey(null);
    }
  }

  async function handleSimulateOverdue() {
    if (!selectedOnLoanId) return;
    setBusyKey("overdue");
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/demo/simulate-overdue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loanId: selectedOnLoanId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: tError(data.error ?? "Simulation failed.") });
        return;
      }
      setFeedback({ type: "ok", text: tActionType("DEMO_SIMULATE_OVERDUE_15D") });
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: tError("Network error") });
    } finally {
      setBusyKey(null);
    }
  }

  async function handleSimulateIdle() {
    if (!selectedAvailableId) return;
    setBusyKey("idle");
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/demo/simulate-idle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookCopyId: selectedAvailableId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: tError(data.error ?? "Simulation failed.") });
        return;
      }
      setFeedback({ type: "ok", text: tActionType("DEMO_SIMULATE_IDLE_90D") });
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: tError("Network error") });
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950">
        <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <p>{t("adm.demoBanner")}</p>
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

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Card 1: Database State Control (Clear Empty / Load Demo Data) */}
        <section className="flex flex-col justify-between rounded-xl border border-rose-200 bg-white p-5 shadow-xs space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-rose-700">
              <RotateCcw className="h-5 w-5" />
              <h3 className="text-base font-bold text-slate-900">
                {t("demo.card1Title")}
              </h3>
            </div>
            <p className="text-xs leading-relaxed text-slate-600">
              {t("demo.card1Desc")}
            </p>
          </div>
          <div className="flex flex-col gap-3 border-t border-slate-100 pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busyKey !== null}
                onClick={() => void handleClearEmpty()}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {busyKey === "clear"
                    ? t("demo.clearing")
                    : t("demo.clearEmptyBtn")}
                </span>
              </button>
              <button
                type="button"
                disabled={busyKey !== null}
                onClick={() => void handleReset()}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {busyKey === "reset"
                    ? t("demo.resetting")
                    : t("demo.card1Btn")}
                </span>
              </button>
            </div>
            <div className="flex items-center justify-end">
              <Link href="/admin" className="text-xs font-semibold text-slate-500 hover:underline">
                {t("demo.checkKpis")}
              </Link>
            </div>
          </div>
        </section>

        {/* Card 2: Simulate Pickup Timeout */}
        <section className="flex flex-col justify-between rounded-xl border border-amber-200 bg-white p-5 shadow-xs space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-amber-700">
              <TimerOff className="h-5 w-5" />
              <h3 className="text-base font-bold text-slate-900">
                {t("demo.card2Title")}
              </h3>
            </div>
            <p className="text-xs leading-relaxed text-slate-600">
              {t("demo.card2Desc")}
            </p>
            <select
              value={selectedReservedId}
              onChange={(e) => setSelectedReservedId(e.target.value)}
              className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
            >
              {reservedLoans.length === 0 && (
                <option value="">{t("demo.noReserved")}</option>
              )}
              {reservedLoans.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.copyId} — {l.title} ({l.borrowerLabel}, {fmtDate(l.pickupDeadline)})
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
            <Link
              href="/admin/circulation"
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              {t("demo.openExpiry")}
            </Link>
            <button
              type="button"
              disabled={!selectedReservedId || busyKey !== null}
              onClick={() => void handleSimulatePickupTimeout()}
              className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
            >
              {busyKey === "timeout" ? t("demo.simulating") : t("demo.card2Btn")}
            </button>
          </div>
        </section>

        {/* Card 3: Simulate Overdue (+15 Days) */}
        <section className="flex flex-col justify-between rounded-xl border border-orange-200 bg-white p-5 shadow-xs space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-orange-700">
              <AlertTriangle className="h-5 w-5" />
              <h3 className="text-base font-bold text-slate-900">
                {t("demo.card3Title")}
              </h3>
            </div>
            <p className="text-xs leading-relaxed text-slate-600">
              {t("demo.card3Desc")}
            </p>
            <select
              value={selectedOnLoanId}
              onChange={(e) => setSelectedOnLoanId(e.target.value)}
              className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
            >
              {onLoanRecords.length === 0 && (
                <option value="">{t("demo.noOnLoan")}</option>
              )}
              {onLoanRecords.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.copyId} — {l.title} ({l.borrowerLabel}, {fmtDate(l.dueDate)})
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
            <Link
              href="/admin/circulation"
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              {t("demo.openEscalation")}
            </Link>
            <button
              type="button"
              disabled={!selectedOnLoanId || busyKey !== null}
              onClick={() => void handleSimulateOverdue()}
              className="rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700 disabled:opacity-50"
            >
              {busyKey === "overdue" ? t("demo.simulating") : t("demo.card3Btn")}
            </button>
          </div>
        </section>

        {/* Card 4: Simulate 90-Day Idle Book */}
        <section className="flex flex-col justify-between rounded-xl border border-teal-200 bg-white p-5 shadow-xs space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-teal-700">
              <Timer className="h-5 w-5" />
              <h3 className="text-base font-bold text-slate-900">
                {t("demo.card4Title")}
              </h3>
            </div>
            <p className="text-xs leading-relaxed text-slate-600">
              {t("demo.card4Desc")}
            </p>
            <select
              value={selectedAvailableId}
              onChange={(e) => setSelectedAvailableId(e.target.value)}
              className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
            >
              {availableBooks.length === 0 && (
                <option value="">{t("demo.noAvail")}</option>
              )}
              {availableBooks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.copyId} — {b.title} ({b.ownerLabel})
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
            <Link
              href="/admin/idle-stock"
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
            >
              <Clock className="h-3.5 w-3.5" />
              {t("demo.openIdle")}
            </Link>
            <button
              type="button"
              disabled={!selectedAvailableId || busyKey !== null}
              onClick={() => void handleSimulateIdle()}
              className="rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
            >
              {busyKey === "idle" ? t("demo.simulating") : t("demo.card4Btn")}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
