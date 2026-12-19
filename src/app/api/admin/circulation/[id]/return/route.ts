import { NextResponse } from "next/server";
import {
  CopyStatus,
  DepositStatus,
  LoanStatus,
  NotificationType,
  Role,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { requireApiAuth } from "@/lib/auth";
import {
  FALLBACK_BOOK_IMAGE,
  isValidPhotoUrl,
  returnInspectionSchema,
} from "@/lib/constraints";
import { formatRM } from "@/lib/format";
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
    const body = await request.json();
    const parsed = returnInspectionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid return inspection input." },
        { status: 400 }
      );
    }

    if (!isValidPhotoUrl(parsed.data.returnConditionPhotoUrl)) {
      return NextResponse.json(
        { error: "Invalid return condition photo URL." },
        { status: 400 }
      );
    }

    const existing = await prisma.loanReservation.findUnique({
      where: { id },
      include: {
        bookCopy: {
          include: { owner: { select: { id: true, name: true } } },
        },
        borrower: { select: { id: true, name: true, matricNo: true } },
        deposit: true,
      },
    });

    if (!existing) {
      return NextResponse.json({ error: "Loan not found." }, { status: 404 });
    }
    const allowed: LoanStatus[] = [
      LoanStatus.ON_LOAN,
      LoanStatus.OVERDUE,
      LoanStatus.ESCALATED,
    ];
    if (!allowed.includes(existing.status)) {
      return NextResponse.json(
        { error: `Only active/overdue loans can be returned (current status: ${existing.status}).` },
        { status: 400 }
      );
    }

    const now = new Date();
    const isOk = parsed.data.outcome === "OK";
    const isOverdueReturn =
      existing.status === LoanStatus.OVERDUE ||
      existing.status === LoanStatus.ESCALATED ||
      Boolean(existing.dueDate && now.getTime() > existing.dueDate.getTime());
    const returnPhoto = parsed.data.returnConditionPhotoUrl || FALLBACK_BOOK_IMAGE;

    const updated = await prisma.$transaction(async (tx) => {
      const loan = await tx.loanReservation.update({
        where: { id },
        data: {
          status: LoanStatus.RETURNED,
          returnedAt: now,
          returnConditionNotes: parsed.data.returnConditionNotes,
          returnConditionPhotoUrl: returnPhoto,
          hasDamageDispute: !isOk,
        },
      });

      const bookCopy = await tx.bookCopy.update({
        where: { id: existing.bookCopy.id },
        data: {
          status: isOk ? CopyStatus.AVAILABLE : CopyStatus.UNDER_REVIEW,
        },
      });

      let deposit = existing.deposit;
      if (existing.deposit) {
        deposit = await tx.deposit.update({
          where: { id: existing.deposit.id },
          data: {
            status: isOk
              ? DepositStatus.REFUND_PENDING
              : DepositStatus.DISPUTED_SETTLED,
            notes: isOk
              ? "Return condition verified OK; simulated deposit ready for refund in Module 4."
              : `Damage dispute flagged on return inspection: ${parsed.data.returnConditionNotes}`,
          },
        });
      }

      if (isOk) {
        await tx.notification.create({
          data: {
            userId: existing.borrowerId,
            type: NotificationType.SYSTEM,
            title: `Return Verified OK: ${existing.bookCopy.copyId}`,
            message: `"${existing.bookCopy.title}" has been returned in good condition. Your slot is released${deposit ? ` and deposit ${deposit.referenceId} (${formatRM(deposit.amountSen)}) is now REFUND_PENDING` : ""}.`,
          },
        });

        await auditLog(
          {
            actorId: auth.user.id,
            actionType: "LOAN_RETURNED_OK",
            entityType: "LoanReservation",
            entityId: loan.id,
            summary: `Returned ${existing.bookCopy.copyId} from ${existing.borrower.matricNo} in OK condition${isOverdueReturn ? " (overdue)" : " (on time)"}. Copy AVAILABLE; deposit ${deposit?.referenceId ?? "N/A"} -> REFUND_PENDING.`,
          },
          tx
        );

        await applyCreditScoreChange({
          userId: existing.borrowerId,
          actorId: auth.user.id,
          delta: isOverdueReturn
            ? CREDIT_DELTA.OVERDUE_RETURN
            : CREDIT_DELTA.CLEAN_ON_TIME_RETURN,
          reason: isOverdueReturn
            ? `Overdue return (${existing.bookCopy.copyId})`
            : `Clean on-time return (${existing.bookCopy.copyId})`,
          entityType: "LoanReservation",
          entityId: loan.id,
          tx,
        });
      } else {
        await tx.notification.createMany({
          data: [
            {
              userId: existing.borrowerId,
              type: NotificationType.SYSTEM,
              title: `Damage Dispute Flagged: ${existing.bookCopy.copyId}`,
              message: `During return inspection, "${existing.bookCopy.title}" was flagged UNDER_REVIEW (${parsed.data.returnConditionNotes}). Deposit status: DISPUTED_SETTLED.`,
            },
            {
              userId: existing.bookCopy.ownerId,
              type: NotificationType.SYSTEM,
              title: `Owner Notice — Copy Under Review: ${existing.bookCopy.copyId}`,
              message: `Your book "${existing.bookCopy.title}" was flagged for damage inspection upon return: ${parsed.data.returnConditionNotes}.`,
            },
          ],
        });

        await auditLog(
          {
            actorId: auth.user.id,
            actionType: "LOAN_RETURNED_DISPUTED",
            entityType: "LoanReservation",
            entityId: loan.id,
            summary: `Flagged damage dispute returning ${existing.bookCopy.copyId} from ${existing.borrower.matricNo}${isOverdueReturn ? " (also overdue)" : ""}. Copy -> UNDER_REVIEW; deposit ${deposit?.referenceId ?? "N/A"} -> DISPUTED_SETTLED. Notes: ${parsed.data.returnConditionNotes}`,
          },
          tx
        );

        await applyCreditScoreChange({
          userId: existing.borrowerId,
          actorId: auth.user.id,
          delta: CREDIT_DELTA.DAMAGE_DISPUTE,
          reason: `Confirmed damage dispute on return (${existing.bookCopy.copyId})`,
          entityType: "LoanReservation",
          entityId: loan.id,
          tx,
        });

        if (isOverdueReturn) {
          await applyCreditScoreChange({
            userId: existing.borrowerId,
            actorId: auth.user.id,
            delta: CREDIT_DELTA.OVERDUE_RETURN,
            reason: `Overdue return (${existing.bookCopy.copyId})`,
            entityType: "LoanReservation",
            entityId: loan.id,
            tx,
          });
        }
      }

      return { loan, bookCopy, deposit };
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Return inspection error:", error);
    return NextResponse.json(
      { error: "Unable to process return inspection." },
      { status: 500 }
    );
  }
}
