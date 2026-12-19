import {
  EmailDeliveryMode,
  EmailDeliveryStatus,
  EmailOutboxType,
  LoanStatus,
  NotificationType,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { syncOverdueLoans } from "@/lib/circulation";
import { formatDate } from "@/lib/format";
import {
  buildLoanReminderEmail,
  getMytCalendarDayStart,
  sendCampusEmail,
} from "@/lib/mailer";

function diffCalendarDays(target: Date, base: Date): number {
  const MYT_OFFSET_MS = 8 * 60 * 60 * 1000;
  const tMyt = new Date(target.getTime() + MYT_OFFSET_MS);
  const bMyt = new Date(base.getTime() + MYT_OFFSET_MS);
  const t = Date.UTC(tMyt.getUTCFullYear(), tMyt.getUTCMonth(), tMyt.getUTCDate());
  const b = Date.UTC(bMyt.getUTCFullYear(), bMyt.getUTCMonth(), bMyt.getUTCDate());
  return Math.round((t - b) / (1000 * 60 * 60 * 24));
}

export interface ReminderSweepResult {
  overdueSynced: number;
  reminder3dCount: number;
  reminderDueCount: number;
  overdueAlertCount: number;
  totalCreated: number;
  emailsCreated: number;
  liveEmailsSent: number;
  simulatedEmailsCreated: number;
}

/**
 * Unified due-date reminder sweep used by both the Admin UI button and Vercel Cron (`/api/cron/reminders`).
 * Creates deduplicated in-app `Notification` records AND out-of-band `EmailOutbox` dispatches
 * (live via Resend when `RESEND_API_KEY` is configured, or simulated outbox offline).
 */
export async function runReminderSweep(
  actorId: string | null
): Promise<ReminderSweepResult> {
  const overdueSync = await syncOverdueLoans(actorId);

  const now = new Date();
  const startOfMytDay = getMytCalendarDayStart(now);

  const loans = await prisma.loanReservation.findMany({
    where: {
      status: {
        in: [LoanStatus.ON_LOAN, LoanStatus.OVERDUE, LoanStatus.ESCALATED],
      },
      dueDate: { not: null },
    },
    include: {
      bookCopy: { select: { copyId: true, title: true } },
      borrower: { select: { id: true, name: true, matricNo: true, email: true } },
    },
  });

  let reminder3dCount = 0;
  let reminderDueCount = 0;
  let overdueAlertCount = 0;
  let emailsCreated = 0;
  let liveEmailsSent = 0;
  let simulatedEmailsCreated = 0;

  const emailsToDispatch: {
    userId: string;
    loanId: string;
    toEmail: string;
    type: EmailOutboxType;
    subject: string;
    bodyText: string;
  }[] = [];

  await prisma.$transaction(async (tx) => {
    for (const loan of loans) {
      if (!loan.dueDate) continue;
      const daysUntilDue = diffCalendarDays(loan.dueDate, now);

      let notifType: NotificationType | null = null;
      let emailType: EmailOutboxType | null = null;
      let title = "";
      let message = "";

      if (
        daysUntilDue < 0 ||
        loan.status === LoanStatus.OVERDUE ||
        loan.status === LoanStatus.ESCALATED
      ) {
        notifType = NotificationType.OVERDUE_ALERT;
        emailType = EmailOutboxType.OVERDUE_ALERT;
        const daysLate = Math.max(1, Math.abs(daysUntilDue));
        title = `Overdue Loan Reminder: ${loan.bookCopy.copyId}`;
        message = `"${loan.bookCopy.title}" was due on ${formatDate(loan.dueDate)} (${daysLate} day(s) overdue). Please return it immediately to avoid escalation and restrictions.`;
      } else if (daysUntilDue === 0) {
        notifType = NotificationType.REMINDER_DUE;
        emailType = EmailOutboxType.REMINDER_DUE;
        title = `Due Today: ${loan.bookCopy.copyId}`;
        message = `"${loan.bookCopy.title}" is due today (${formatDate(loan.dueDate)}). Remember: no renewals in v1.`;
      } else if (daysUntilDue >= 1 && daysUntilDue <= 3) {
        notifType = NotificationType.REMINDER_3D;
        emailType = EmailOutboxType.REMINDER_3D;
        title = `Due in ${daysUntilDue} Day(s): ${loan.bookCopy.copyId}`;
        message = `"${loan.bookCopy.title}" is due on ${formatDate(loan.dueDate)}. Please plan your return to the collection point (no renewals in v1).`;
      }

      if (!notifType || !emailType) continue;

      // Deduplicate in-app Notification on the same MYT calendar day
      const existingNotif = await tx.notification.findFirst({
        where: {
          userId: loan.borrowerId,
          type: notifType,
          title: { contains: loan.bookCopy.copyId },
          createdAt: { gte: startOfMytDay },
        },
        select: { id: true },
      });

      if (!existingNotif) {
        await tx.notification.create({
          data: {
            userId: loan.borrowerId,
            type: notifType,
            title,
            message,
          },
        });
        if (notifType === NotificationType.REMINDER_3D) reminder3dCount += 1;
        else if (notifType === NotificationType.REMINDER_DUE) reminderDueCount += 1;
        else if (notifType === NotificationType.OVERDUE_ALERT) overdueAlertCount += 1;
      }

      // Deduplicate EmailOutbox per (loanId, type) on the same MYT calendar day
      const existingEmail = await tx.emailOutbox.findFirst({
        where: {
          loanId: loan.id,
          type: emailType,
          createdAt: { gte: startOfMytDay },
        },
        select: { id: true },
      });

      if (!existingEmail) {
        const emailContent = buildLoanReminderEmail({
          borrowerName: loan.borrower.name,
          bookTitle: loan.bookCopy.title,
          copyId: loan.bookCopy.copyId,
          dueDate: loan.dueDate,
          type: emailType,
          daysUntilDue,
        });
        emailsToDispatch.push({
          userId: loan.borrowerId,
          loanId: loan.id,
          toEmail: loan.borrower.email,
          type: emailType,
          subject: emailContent.subject,
          bodyText: emailContent.bodyText,
        });
      }
    }
  });

  // Dispatch emails outside the transaction so external Resend calls never hold SQLite locks
  for (const email of emailsToDispatch) {
    const saved = await sendCampusEmail(email);
    emailsCreated += 1;
    if (
      saved.deliveryMode === EmailDeliveryMode.LIVE_EMAIL &&
      saved.status === EmailDeliveryStatus.SENT
    ) {
      liveEmailsSent += 1;
    } else if (saved.status === EmailDeliveryStatus.SIMULATED) {
      simulatedEmailsCreated += 1;
    }
  }

  const totalCreated = reminder3dCount + reminderDueCount + overdueAlertCount;

  await auditLog({
    actorId,
    actionType: "REMINDER_SWEEP_EXECUTED",
    entityType: "Notification",
    entityId: "reminder-sweep",
    summary: `Due-date reminder sweep ran: ${totalCreated} alert(s) (3D: ${reminder3dCount}, DUE: ${reminderDueCount}, OVERDUE: ${overdueAlertCount}) & ${emailsCreated} email(s) dispatched (live: ${liveEmailsSent}, simulated: ${simulatedEmailsCreated}; overdueSynced: ${overdueSync.overdueMarkedCount}).`,
  });

  return {
    overdueSynced: overdueSync.overdueMarkedCount,
    reminder3dCount,
    reminderDueCount,
    overdueAlertCount,
    totalCreated,
    emailsCreated,
    liveEmailsSent,
    simulatedEmailsCreated,
  };
}
