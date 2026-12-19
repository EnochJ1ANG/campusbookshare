import {
  EmailDeliveryMode,
  EmailDeliveryStatus,
  type EmailOutboxType,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/format";

export interface SendCampusEmailInput {
  userId: string;
  loanId?: string | null;
  toEmail: string;
  type: EmailOutboxType;
  subject: string;
  bodyText: string;
}

/**
 * Returns the UTC timestamp corresponding to 00:00:00 on the current Malaysia Time (UTC+8) calendar day.
 * Used for deduplicating same-day email reminders reliably regardless of server timezone.
 */
export function getMytCalendarDayStart(date: Date = new Date()): Date {
  const MYT_OFFSET_MS = 8 * 60 * 60 * 1000;
  const mytTime = new Date(date.getTime() + MYT_OFFSET_MS);
  const startUtcMs =
    Date.UTC(mytTime.getUTCFullYear(), mytTime.getUTCMonth(), mytTime.getUTCDate()) -
    MYT_OFFSET_MS;
  return new Date(startUtcMs);
}

/**
 * Dual-mode campus email dispatcher.
 * - Live mode: if `RESEND_API_KEY` is configured, dispatches via Resend REST API.
 * - Offline/demo mode: saves full formatted email to `EmailOutbox` with `SIMULATED_OUTBOX` / `SIMULATED`.
 * Never throws on network/provider errors so cron sweeps and demo workflows stay resilient.
 */
export async function sendCampusEmail({
  userId,
  loanId = null,
  toEmail,
  type,
  subject,
  bodyText,
}: SendCampusEmailInput) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from =
    process.env.EMAIL_FROM?.trim() || "CampusBookShare <onboarding@resend.dev>";

  let deliveryMode: EmailDeliveryMode = EmailDeliveryMode.SIMULATED_OUTBOX;
  let status: EmailDeliveryStatus = EmailDeliveryStatus.SIMULATED;

  if (apiKey) {
    deliveryMode = EmailDeliveryMode.LIVE_EMAIL;
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [toEmail],
          subject,
          text: bodyText,
        }),
      });
      if (res.ok) {
        status = EmailDeliveryStatus.SENT;
      } else {
        const errText = await res.text().catch(() => "");
        console.error(`Resend API error (${res.status}):`, errText);
        status = EmailDeliveryStatus.FAILED;
      }
    } catch (error) {
      console.error("Resend email dispatch failed:", error);
      status = EmailDeliveryStatus.FAILED;
    }
  }

  return prisma.emailOutbox.create({
    data: {
      userId,
      loanId,
      toEmail,
      type,
      subject,
      bodyText,
      deliveryMode,
      status,
    },
  });
}

export function buildLoanReminderEmail(input: {
  borrowerName: string;
  bookTitle: string;
  copyId: string;
  dueDate: Date;
  type: "REMINDER_3D" | "REMINDER_DUE" | "OVERDUE_ALERT";
  daysUntilDue: number;
}): { subject: string; bodyText: string } {
  const dueStr = formatDate(input.dueDate);

  if (input.type === "OVERDUE_ALERT") {
    const daysLate = Math.max(1, Math.abs(input.daysUntilDue));
    return {
      subject: `[CampusBookShare] URGENT: Overdue Book (${input.copyId}) — ${daysLate} Day(s) Past Due`,
      bodyText: [
        `Hello ${input.borrowerName},`,
        "",
        `Your borrowed textbook is now overdue and requires immediate return:`,
        `- Book Title: ${input.bookTitle}`,
        `- Copy ID: ${input.copyId}`,
        `- Due Date: ${dueStr}`,
        `- Days Overdue: ${daysLate} day(s)`,
        "",
        `Please return this copy to the Campus Collection Point immediately (weekdays 9:00 AM – 5:00 PM).`,
        `Note: Renewals are not available in v1.`,
        `Credit Score Warning: Overdue returns incur -20 credit score. Loans >= 14 days overdue may be escalated (-20 credit score) and placed on the restricted borrowing list.`,
        "",
        `— CampusBookShare (USM CAT304 · UN SDG 12.5)`,
      ].join("\n"),
    };
  }

  if (input.type === "REMINDER_DUE") {
    return {
      subject: `[CampusBookShare] Due Today: Return "${input.bookTitle}" (${input.copyId})`,
      bodyText: [
        `Hello ${input.borrowerName},`,
        "",
        `This is a reminder that your borrowed textbook is due TODAY:`,
        `- Book Title: ${input.bookTitle}`,
        `- Copy ID: ${input.copyId}`,
        `- Due Date: ${dueStr}`,
        "",
        `Please return it to the Campus Collection Point before 5:00 PM today.`,
        `Note: Renewals are not available in v1.`,
        `Credit Score Info: Clean on-time returns earn +10 credit score; overdue returns incur -20 credit score.`,
        "",
        `— CampusBookShare (USM CAT304 · UN SDG 12.5)`,
      ].join("\n"),
    };
  }

  return {
    subject: `[CampusBookShare] Reminder: Return "${input.bookTitle}" (${input.copyId}) in ${input.daysUntilDue} Day(s)`,
    bodyText: [
      `Hello ${input.borrowerName},`,
      "",
      `This is a friendly reminder regarding your upcoming CampusBookShare due date:`,
      `- Book Title: ${input.bookTitle}`,
      `- Copy ID: ${input.copyId}`,
      `- Due Date: ${dueStr} (${input.daysUntilDue} day(s) remaining)`,
      "",
      `Please return the book to the Campus Collection Point (weekdays 9:00 AM – 5:00 PM).`,
      `Note: Renewals are not available in v1.`,
      `Credit Score Info: Clean on-time returns earn +10 credit score; overdue returns incur -20 credit score.`,
      "",
      `Thank you for supporting UN SDG 12.5 sustainable book sharing!`,
    ].join("\n"),
  };
}

export function buildIdleNoticeEmail(input: {
  ownerName: string;
  bookTitle: string;
  copyId: string;
  idleDays: number;
  deadline: Date;
}): { subject: string; bodyText: string } {
  return {
    subject: `[CampusBookShare] 14-Day Idle-Stock Notice: ${input.copyId}`,
    bodyText: [
      `Hello ${input.ownerName},`,
      "",
      `Your shared textbook has had no loans for ${input.idleDays} days:`,
      `- Book Title: ${input.bookTitle}`,
      `- Copy ID: ${input.copyId}`,
      `- Response Deadline: ${formatDate(input.deadline)} (14-day window)`,
      "",
      `Please log in and visit /my-books to record your explicit consent:`,
      `  1) Renew Storage (keep listed for another 90 days)`,
      `  2) Arrange Retrieval (collect your copy at the Campus Collection Point)`,
      `  3) Donate (transfer out upon your consent)`,
      "",
      `Policy Guarantee: No book is ever automatically disposed of or withdrawn without your explicit consent.`,
      "",
      `— CampusBookShare (USM CAT304 · UN SDG 12.5)`,
    ].join("\n"),
  };
}
