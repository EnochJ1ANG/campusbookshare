"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  BellRing,
  CheckCircle2,
  LayoutDashboard,
  Mail,
} from "lucide-react";
import {
  EmailOutboxViewer,
  type EmailOutboxRow,
} from "@/components/EmailOutboxViewer";
import { useI18n } from "@/lib/i18n";

export function AdminDashboardTabs({
  overviewContent,
  emails,
}: {
  overviewContent: React.ReactNode;
  emails: EmailOutboxRow[];
}) {
  const router = useRouter();
  const { t, tError } = useI18n();
  const [tab, setTab] = useState<"overview" | "emails">("overview");
  const [sweeping, setSweeping] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  async function handleRunSweep() {
    setSweeping(true);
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
      setSweeping(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab("overview")}
          className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
            tab === "overview"
              ? "border-emerald-300 bg-emerald-600 text-white shadow-xs"
              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          <LayoutDashboard className="h-3.5 w-3.5" />
          {t("email.adminTabOverview")}
        </button>
        <button
          type="button"
          onClick={() => setTab("emails")}
          className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
            tab === "emails"
              ? "border-emerald-300 bg-emerald-600 text-white shadow-xs"
              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          <Mail className="h-3.5 w-3.5" />
          {t("email.adminTabLog")} ({emails.length})
        </button>
      </div>

      {tab === "overview" ? (
        overviewContent
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                {t("email.adminTabLog")} ({emails.length})
              </h3>
              <p className="text-xs text-slate-500">{t("email.logSubtitle")}</p>
            </div>
            <button
              type="button"
              disabled={sweeping}
              onClick={() => void handleRunSweep()}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
            >
              <BellRing className="h-4 w-4" />
              {sweeping ? t("notif.sweeping") : t("notif.sweepBtn")}
            </button>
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

          <EmailOutboxViewer emails={emails} mode="admin" />
        </div>
      )}
    </div>
  );
}
