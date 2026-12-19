import { NextResponse } from "next/server";
import { LoanStatus, NotificationType, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { requireApiAuth } from "@/lib/auth";
import { escalateOverdueSchema } from "@/lib/constraints";
import { daysBetween } from "@/lib/format";
import { CREDIT_DELTA } from "@/lib/credit";
import { applyCreditScoreChange } from "@/lib/credit-service";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(Role.ADMIN);
  if (auth.response) return auth.response;

  try {
    const { id } = await context.params;
    const body = await request.json().catch(() => ({}));
    const parsed = escalateOverdueSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid escalation payload." },
        { status: 400 }
      );
    }

    const existing = await prisma.loanReservation.findUnique({
      where: { id },
      include: {
        bookCopy: { select: { id: true, copyId: true, title: true } },
        borrower: { select: { id: true, name: true, matricNo: true } },
      },
    });
    if (!existing) {
      return NextResponse.json({ error: "Loan not found." }, { status: 404 });
    }
    if (
      existing.status !== LoanStatus.OVERDUE &&
      existing.status !== LoanStatus.ESCALATED
    ) {
      return NextResponse.json(
        { error: `Only OVERDUE loans can be escalated (current status: ${existing.status}).` },
        { status: 400 }
      );
    }

    const overdueDays = existing.dueDate ? daysBetween(existing.dueDate) : 0;
    if (overdueDays < 14) {
      return NextResponse.json(
        {
          error: `Escalation requires loans to be at least 14 days overdue (currently ${overdueDays} days overdue).`,
        },
        { status: 400 }
      );
    }

    const finalReason =
      parsed.data.reason ||
      `Loan ${existing.bookCopy.copyId} overdue by ${overdueDays} days (>= 14-day escalation threshold).`;

    const wasAlreadyEscalated = existing.status === LoanStatus.ESCALATED;

    const updated = await prisma.$transaction(async (tx) => {
      const loan = await tx.loanReservation.update({
        where: { id },
        data: { status: LoanStatus.ESCALATED },
      });

      if (parsed.data.addToRestrictedList) {
        await tx.user.update({
          where: { id: existing.borrowerId },
          data: {
            isRestrictedList: true,
            restrictionReason: finalReason,
          },
        });
      }

      await tx.notification.create({
        data: {
          userId: existing.borrowerId,
          type: NotificationType.RESTRICTION,
          title: `Overdue Loan Escalated: ${existing.bookCopy.copyId}`,
          message: `Your loan for "${existing.bookCopy.title}" is ${overdueDays} days overdue and has been escalated${parsed.data.addToRestrictedList ? ". Your account has been added to the restricted borrowing list." : "."}`,
        },
      });

      await auditLog(
        {
          actorId: auth.user.id,
          actionType: "LOAN_ESCALATED_14D",
          entityType: "LoanReservation",
          entityId: loan.id,
          summary: `Escalated ${existing.bookCopy.copyId} (${existing.borrower.matricNo}, ${overdueDays} days overdue)${parsed.data.addToRestrictedList ? " and added student to non-public restricted list" : ""}. Reason: ${finalReason}`,
        },
        tx
      );

      if (!wasAlreadyEscalated) {
        await applyCreditScoreChange({
          userId: existing.borrowerId,
          actorId: auth.user.id,
          delta: CREDIT_DELTA.ESCALATION_14D,
          reason: `14-day overdue escalation (${existing.bookCopy.copyId}, ${overdueDays} days overdue)`,
          entityType: "LoanReservation",
          entityId: loan.id,
          tx,
        });
      }

      return loan;
    });

    return NextResponse.json({ loan: updated, overdueDays });
  } catch (error) {
    console.error("Escalate loan error:", error);
    return NextResponse.json(
      { error: "Unable to escalate overdue loan." },
      { status: 500 }
    );
  }
}
