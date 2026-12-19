import { NextResponse } from "next/server";
import {
  CopyStatus,
  LoanStatus,
  NotificationType,
  Role,
} from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { requireApiAuth } from "@/lib/auth";
import { isDemoModeEnabled } from "@/lib/demo-mode";
import { addCalendarDays, formatDate } from "@/lib/format";

const schema = z.object({
  loanId: z.string().trim().min(1, "Please select an ON_LOAN book."),
});

export async function POST(request: Request) {
  if (!isDemoModeEnabled()) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  const auth = await requireApiAuth(Role.ADMIN);
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid loanId." },
        { status: 400 }
      );
    }

    const existing = await prisma.loanReservation.findUnique({
      where: { id: parsed.data.loanId },
      include: {
        bookCopy: { select: { id: true, copyId: true, title: true } },
        borrower: { select: { id: true, name: true, matricNo: true } },
      },
    });
    if (!existing) {
      return NextResponse.json({ error: "Loan not found." }, { status: 404 });
    }
    if (existing.status !== LoanStatus.ON_LOAN) {
      return NextResponse.json(
        { error: `Only ON_LOAN records can simulate overdue +15 days (current: ${existing.status}).` },
        { status: 400 }
      );
    }

    const now = new Date();
    const simulatedCollectedAt = addCalendarDays(now, -29);
    const simulatedDueDate = addCalendarDays(now, -15);

    const updated = await prisma.$transaction(async (tx) => {
      const loan = await tx.loanReservation.update({
        where: { id: existing.id },
        data: {
          status: LoanStatus.OVERDUE,
          collectedAt: simulatedCollectedAt,
          dueDate: simulatedDueDate,
        },
      });

      await tx.bookCopy.update({
        where: { id: existing.bookCopy.id },
        data: { status: CopyStatus.OVERDUE },
      });

      await tx.notification.create({
        data: {
          userId: existing.borrowerId,
          type: NotificationType.OVERDUE_ALERT,
          title: `Overdue Loan — 15 Days Past Due (${existing.bookCopy.copyId})`,
          message: `[DEMO] "${existing.bookCopy.title}" is now simulated as 15 days overdue (due ${formatDate(simulatedDueDate)}). Borrowing is blocked until returned.`,
        },
      });

      await auditLog(
        {
          actorId: auth.user.id,
          actionType: "DEMO_SIMULATE_OVERDUE_15D",
          entityType: "LoanReservation",
          entityId: loan.id,
          summary: `[DEMO] Simulated 15 days overdue on ${existing.bookCopy.copyId} (${existing.borrower.matricNo}); due date set to ${formatDate(simulatedDueDate)}.`,
        },
        tx
      );

      return loan;
    });

    return NextResponse.json({
      loan: updated,
      message: `Simulated +15 days overdue on ${existing.bookCopy.copyId}. Ready for overdue blocking, reminders & 14-day escalation.`,
    });
  } catch (error) {
    console.error("Simulate overdue error:", error);
    return NextResponse.json(
      { error: "Unable to simulate overdue loan." },
      { status: 500 }
    );
  }
}
