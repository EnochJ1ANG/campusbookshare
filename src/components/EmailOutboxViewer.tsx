"use client";

import React, { useState } from "react";
import { Eye, Mail, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export interface EmailOutboxRow {
  id: string;
  toEmail: string;
  type: string;
  subject: string;
  bodyText: string;
  deliveryMode: "LIVE_EMAIL" | "SIMULATED_OUTBOX";
  status: "SENT" | "SIMULATED" | "FAILED";
  createdAt: string;
  user?: { name: string; matricNo: string };
}

const TYPE_STYLE: Record<string, string> = {
  REMINDER_3D: "bg-sky-50 text-sky-800 border-sky-200",
  REMINDER_DUE: "bg-amber-50 text-amber-800 border-amber-200",
  OVERDUE_ALERT: "bg-rose-50 text-rose-800 border-rose-200",
  IDLE_NOTICE: "bg-orange-50 text-orange-800 border-orange-200",
};

const STATUS_STYLE: Record<EmailOutboxRow["status"], string> = {
  SENT: "bg-emerald-50 text-emerald-800 border-emerald-200",
  SIMULATED: "bg-teal-50 text-teal-800 border-teal-200",
  FAILED: "bg-rose-50 text-rose-800 border-rose-200",
};

export function EmailOutboxViewer({
  emails,
  mode,
}: {
  emails: EmailOutboxRow[];
  mode: "admin" | "student";
}) {
  const { t, tNotificationType, fmtDateTime } = useI18n();
  const [selected, setSelected] = useState<EmailOutboxRow | null>(null);

  const deliveryLabel = (dm: EmailOutboxRow["deliveryMode"]) =>
    dm === "LIVE_EMAIL" ? t("email.modeLive") : t("email.modeSim");

  const statusLabel = (st: EmailOutboxRow["status"]) =>
    st === "SENT"
      ? t("email.statusSent")
      : st === "FAILED"
      ? t("email.statusFailed")
      : t("email.statusSim");

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-xs text-teal-900">
        {t("email.offlineBanner")}
      </div>

      {emails.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-10 text-center text-xs text-slate-500">
          {mode === "admin" ? t("email.emptyAdmin") : t("email.emptyStudent")}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">{t("email.colType")}</th>
                  <th className="px-4 py-3">{t("email.colRecipient")}</th>
                  <th className="px-4 py-3">{t("email.colSubject")}</th>
                  <th className="px-4 py-3">{t("email.colDelivery")}</th>
                  <th className="px-4 py-3">{t("email.colSentAt")}</th>
                  <th className="px-4 py-3 text-right">{t("common.actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {emails.map((email) => (
                  <tr
                    key={email.id}
                    className="cursor-pointer align-top hover:bg-slate-50/80"
                    onClick={() => setSelected(email)}
                  >
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block whitespace-nowrap rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold ${
                          TYPE_STYLE[email.type] ??
                          "bg-slate-100 text-slate-700 border-slate-200"
                        }`}
                      >
                        {tNotificationType(email.type)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {email.user && (
                        <p className="font-semibold text-slate-900">
                          {email.user.name}{" "}
                          <span className="font-mono text-[10px] font-normal text-slate-500">
                            ({email.user.matricNo})
                          </span>
                        </p>
                      )}
                      <p className="font-mono text-[11px] text-slate-600">
                        {email.toEmail}
                      </p>
                    </td>
                    <td className="max-w-[260px] px-4 py-3">
                      <p className="line-clamp-2 font-medium text-slate-900">
                        {email.subject}
                      </p>
                    </td>
                    <td className="px-4 py-3 space-y-1">
                      <span
                        className={`inline-block whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-semibold ${STATUS_STYLE[email.status]}`}
                      >
                        {statusLabel(email.status)}
                      </span>
                      <p className="text-[10px] text-slate-500">
                        {deliveryLabel(email.deliveryMode)}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-[11px] text-slate-500">
                      {fmtDateTime(email.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelected(email);
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Eye className="h-3 w-3" />
                        {t("email.previewBtn")}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Email Preview Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                  <Mail className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900">
                    {t("email.previewTitle")}
                  </h3>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold ${
                        TYPE_STYLE[selected.type] ??
                        "bg-slate-100 text-slate-700 border-slate-200"
                      }`}
                    >
                      {tNotificationType(selected.type)}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${STATUS_STYLE[selected.status]}`}
                    >
                      {statusLabel(selected.status)} · {deliveryLabel(selected.deliveryMode)}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {fmtDateTime(selected.createdAt)}
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label={t("common.cancel")}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs space-y-1">
              <p>
                <span className="font-semibold text-slate-600">
                  {t("email.toLabel")}
                </span>{" "}
                <span className="font-mono text-slate-900">
                  {selected.toEmail}
                </span>
              </p>
              <p>
                <span className="font-semibold text-slate-600">
                  {t("email.subjectLabel")}
                </span>{" "}
                <span className="font-semibold text-slate-900">
                  {selected.subject}
                </span>
              </p>
            </div>

            <div>
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                {t("email.bodyLabel")}
              </p>
              <pre className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-white p-4 font-sans text-xs leading-relaxed text-slate-800">
                {selected.bodyText}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
