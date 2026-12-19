import crypto from "node:crypto";
import {
  CopyStatus,
  LoanStatus,
  NotificationType,
  type Prisma,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { daysBetween, formatDate } from "@/lib/format";

/**
 * Generates a unique simulated deposit reference ID in `DEP-YYYYMM-XXXX` format.
 * Uses the current month prefix and checks for collisions inside the active transaction.
 */
export async function generateNextDepositRef(
  tx: Prisma.TransactionClient,
  now: Date = new Date()
): Promise<string> {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const prefix = `DEP-${year}${month}-`;

  const existing = await tx.deposit.findMany({
    where: { referenceId: { startsWith: prefix } },
    select: { referenceId: true },
  });

  let maxNum = 0;
  for (const row of existing) {
    const suffix = row.referenceId.slice(prefix.length);
    if (/^\d+$/.test(suffix)) {
      maxNum = Math.max(maxNum, Number.parseInt(suffix, 10));
    }
  }

  const candidate = `${prefix}${String(maxNum + 1).padStart(4, "0")}`;
  const collision = await tx.deposit.findUnique({
    where: { referenceId: candidate },
    select: { id: true },
  });
  if (!collision) return candidate;

  return `${prefix}${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
}

/**
 * Finds all ON_LOAN items past their dueDate and atomically transitions them
 * to OVERDUE on both LoanReservation and BookCopy, creating OVERDUE_ALERT
 * notifications and AuditLog entries.
 */
export async function syncOverdueLoans(actorId?: string | null): Promise<{
  overdueMarkedCount: number;
  updatedLoanIds: string[];
}> {
  const now = new Date();
  const pastDueLoans = await prisma.loanReservation.findMany({
    where: {
      status: LoanStatus.ON_LOAN,
      dueDate: { lt: now },
    },
    include: {
      bookCopy: { select: { id: true, copyId: true, title: true } },
      borrower: { select: { id: true, name: true, matricNo: true } },
    },
  });

  if (pastDueLoans.length === 0) {
    return { overdueMarkedCount: 0, updatedLoanIds: [] };
  }

  const updatedLoanIds: string[] = [];

  await prisma.$transaction(async (tx) => {
    for (const loan of pastDueLoans) {
      const updated = await tx.loanReservation.updateMany({
        where: { id: loan.id, status: LoanStatus.ON_LOAN },
        data: { status: LoanStatus.OVERDUE },
      });
      if (updated.count === 0) continue;

      await tx.bookCopy.update({
        where: { id: loan.bookCopy.id },
        data: { status: CopyStatus.OVERDUE },
      });

      const overdueDays = loan.dueDate ? Math.max(1, daysBetween(loan.dueDate, now)) : 1;

      await tx.notification.create({
        data: {
          userId: loan.borrowerId,
          type: NotificationType.OVERDUE_ALERT,
          title: `Loan Overdue: ${loan.bookCopy.copyId}`,
          message: `"${loan.bookCopy.title}" was due on ${formatDate(loan.dueDate)} (${overdueDays} day(s) overdue). New reservations are blocked until returned.`,
        },
      });

      await auditLog(
        {
          actorId: actorId ?? null,
          actionType: "LOAN_AUTO_MARKED_OVERDUE",
          entityType: "LoanReservation",
          entityId: loan.id,
          summary: `Automatically marked ${loan.bookCopy.copyId} (${loan.borrower.matricNo}) as OVERDUE (${overdueDays} day(s) past due).`,
        },
        tx
      );

      updatedLoanIds.push(loan.id);
    }
  });

  return {
    overdueMarkedCount: updatedLoanIds.length,
    updatedLoanIds,
  };
}
