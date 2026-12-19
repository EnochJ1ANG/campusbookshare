"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Bell,
  BellRing,
  Check,
  CheckCheck,
  CheckCircle2,
  Mail,
} from "lucide-react";
import {
  EmailOutboxViewer,
  type EmailOutboxRow,
} from "@/components/EmailOutboxViewer";
import { useI18n } from "@/lib/i18n";

export interface NotificationRow {
  id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

const TYPE_STYLE: Record<string, string> = {
  REMINDER_3D: "bg-sky-50 text-sky-800 border-sky-200",
  REMINDER_DUE: "bg-amber-50 text-amber-800 border-amber-200",
  OVERDUE_ALERT: "bg-rose-50 text-rose-800 border-rose-200",
  IDLE_NOTICE: "bg-orange-50 text-orange-800 border-orange-200",
  RESTRICTION: "bg-purple-50 text-purple-800 border-purple-200",
  SYSTEM: "bg-emerald-50 text-emerald-800 border-emerald-200",
};

export function NotificationsClient({
  notifications,
  emails = [],
  isAdmin,
}: {
  notifications: NotificationRow[];
  emails?: EmailOutboxRow[];
  isAdmin: boolean;
}) {
  const router = useRouter();
  const { t, tNotificationType, tError, fmtDateTime } = useI18n();
  const [sectionTab, setSectionTab] = useState<"inapp" | "email">("inapp");
  const [filter, setFilter] = useState<"ALL" | "UNREAD">("ALL");
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const visible =
    filter === "UNREAD" ? notifications.filter((n) => !n.isRead) : notifications;

  async function markRead(id: string) {
    setBusyKey(id);
    try {
      const res = await fetch(`/api/notifications/${id}/read`, {
        method: "PATCH",
      });
      if (res.ok) {
        window.dispatchEvent(new Event("campusbookshare:unread-updated"));
        router.refresh();
      }
    } finally {
      setBusyKey(null);
    }
  }

  async function markAllRead() {
    setBusyKey("mark-all");
    setFeedback(null);
    try {
      const res = await fetch("/api/notifications/mark-all-read", {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok) {
        setFeedback({
          type: "ok",
          text: t("notif.markedAllOk", { n: data.markedCount }),
        });
        window.dispatchEvent(new Event("campusbookshare:unread-updated"));
        router.refresh();
      }
    } finally {
      setBusyKey(null);
    }
  }

  async function runReminderSweep() {
    setBusyKey("sweep");
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/notifications/reminder-sweep", {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: tError(data.error ?? "Unable to run reminder sweep."),
        });
        return;
      }
      setFeedback({
        type: "ok",
        text: t("notif.sweepOkWithEmails", {
          total: data.totalCreated,
          d3: data.reminder3dCount,
          due: data.reminderDueCount,
          od: data.overdueAlertCount,
          emails: data.emailsCreated ?? 0,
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

  return (
    <div className="space-y-5">
      {isAdmin && (
        <section className="flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-bold text-emerald-900">
              {t("notif.sweepTitle")}
            </h3>
            <p className="mt-0.5 text-xs text-emerald-800/90">
              {t("notif.sweepSub")}
            </p>
          </div>
          <button
            type="button"
            disabled={busyKey === "sweep"}
            onClick={() => void runReminderSweep()}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
          >
            <BellRing className="h-4 w-4" />
            {busyKey === "sweep" ? t("notif.sweeping") : t("notif.sweepBtn")}
          </button>
        </section>
      )}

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

      {/* Tabs: In-App Notifications vs Simulated Campus Email Inbox */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSectionTab("inapp")}
          className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
            sectionTab === "inapp"
              ? "border-emerald-300 bg-emerald-600 text-white shadow-xs"
              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          <Bell className="h-3.5 w-3.5" />
          {t("email.studentTabInApp")} ({notifications.length})
        </button>
        <button
          type="button"
          onClick={() => setSectionTab("email")}
          className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
            sectionTab === "email"
              ? "border-emerald-300 bg-emerald-600 text-white shadow-xs"
              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          <Mail className="h-3.5 w-3.5" />
          {t("email.studentTabInbox")} ({emails.length})
        </button>
      </div>

      {sectionTab === "email" ? (
        <div className="space-y-3">
          <p className="text-xs text-slate-600">
            {isAdmin ? t("email.logSubtitle") : t("email.inboxSubtitle")}
          </p>
          <EmailOutboxViewer
            emails={emails}
            mode={isAdmin ? "admin" : "student"}
          />
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setFilter("ALL")}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
              filter === "ALL"
                ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {t("common.all")} ({notifications.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter("UNREAD")}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
              filter === "UNREAD"
                ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {t("common.unread")} ({unreadCount})
          </button>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            disabled={busyKey === "mark-all"}
            onClick={() => void markAllRead()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            {t("notif.markAllRead")}
          </button>
        )}
      </div>

      {visible.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-10 text-center text-xs text-slate-500">
          {filter === "UNREAD" ? t("notif.emptyUnread") : t("notif.empty")}
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((n) => (
            <article
              key={n.id}
              className={`rounded-xl border p-4 shadow-xs transition ${
                n.isRead
                  ? "border-slate-200 bg-white"
                  : "border-emerald-200 bg-emerald-50/40"
              }`}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold ${
                        TYPE_STYLE[n.type] ?? "bg-slate-100 text-slate-700 border-slate-200"
                      }`}
                    >
                      {tNotificationType(n.type)}
                    </span>
                    {!n.isRead && (
                      <span className="h-2 w-2 rounded-full bg-emerald-500" aria-label={t("common.unread")} />
                    )}
                    <span className="text-[11px] text-slate-400">
                      {fmtDateTime(n.createdAt)}
                    </span>
                  </div>
                  <h4 className="text-sm font-semibold text-slate-900">
                    {n.title}
                  </h4>
                  <p className="text-xs leading-relaxed text-slate-600">
                    {n.message}
                  </p>
                </div>

                {!n.isRead && (
                  <button
                    type="button"
                    disabled={busyKey === n.id}
                    onClick={() => void markRead(n.id)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    {t("notif.markRead")}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
        </>
      )}
    </div>
  );
}
