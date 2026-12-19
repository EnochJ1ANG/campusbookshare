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
import { generateNextDepositRef } from "@/lib/circulation";
import { calculateDiscountedDeposit } from "@/lib/credit";
import { collectLoanSchema, LOAN_DURATION_DAYS } from "@/lib/constraints";
import { addCalendarDays, formatDate, formatRM } from "@/lib/format";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(Role.ADMIN);
  if (auth.response) return auth.response;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = collectLoanSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid collection verification details." },
        { status: 400 }
      );
    }

    const existing = await prisma.loanReservation.findUnique({
      where: { id },
      include: {
        bookCopy: true,
        borrower: { select: { id: true, name: true, matricNo: true, creditScore: true } },
        deposit: true,
      },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Reservation record not found." },
        { status: 404 }
      );
    }
    if (existing.status !== LoanStatus.RESERVED) {
      return NextResponse.json(
        { error: `Only RESERVED items can be issued (current status: ${existing.status}).` },
        { status: 400 }
      );
    }

    if (
      parsed.data.verifiedCopyId.trim().toUpperCase() !==
      existing.bookCopy.copyId.toUpperCase()
    ) {
      return NextResponse.json(
        {
          error: `Copy ID mismatch. Expected "${existing.bookCopy.copyId}".`,
        },
        { status: 400 }
      );
    }
    if (
      parsed.data.verifiedMatricNo.trim().toUpperCase() !==
      existing.borrower.matricNo.toUpperCase()
    ) {
      return NextResponse.json(
        {
          error: `Student matric number mismatch. Expected "${existing.borrower.matricNo}".`,
        },
        { status: 400 }
      );
    }

    const now = new Date();
    const dueDate = addCalendarDays(now, LOAN_DURATION_DAYS);

    const updated = await prisma.$transaction(async (tx) => {
      let deposit;
      if (existing.deposit) {
        deposit = await tx.deposit.update({
          where: { id: existing.deposit.id },
          data: {
            status: DepositStatus.CONFIRMED,
            notes:
              parsed.data.notes ||
              "Simulated deposit confirmed at collection desk upon pickup.",
          },
        });
      } else {
        const ref = await generateNextDepositRef(tx, now);
        const calc = calculateDiscountedDeposit(
          existing.bookCopy.approvedValueSen,
          existing.borrower.creditScore
        );
        deposit = await tx.deposit.create({
          data: {
            loanId: existing.id,
            borrowerId: existing.borrowerId,
            baseValueSen: calc.baseValueSen,
            discountPercent: calc.discountPercent,
            amountSen: calc.amountSen,
            referenceId: ref,
            status: DepositStatus.CONFIRMED,
            notes: `Simulated deposit confirmed at collection desk upon pickup (${calc.tier.tier}: ${calc.discountPercent}% off ${formatRM(calc.baseValueSen)}).`,
          },
        });
      }

      const loan = await tx.loanReservation.update({
        where: { id: existing.id },
        data: {
          status: LoanStatus.ON_LOAN,
          collectedAt: now,
          dueDate,
          matricCardVerifiedOnPickup: true,
          verifiedByAdminId: auth.user.id,
        },
      });

      await tx.bookCopy.update({
        where: { id: existing.bookCopy.id },
        data: {
          status: CopyStatus.ON_LOAN,
          lastLoanedAt: now,
        },
      });

      await tx.notification.create({
        data: {
          userId: existing.borrowerId,
          type: NotificationType.SYSTEM,
          title: `Book Collected: ${existing.bookCopy.copyId}`,
          message: `You have collected "${existing.bookCopy.title}". Due date: ${formatDate(dueDate)} (14 calendar days, no renewals in v1). Simulated deposit ${deposit.referenceId} (${formatRM(deposit.amountSen)}) is CONFIRMED.`,
        },
      });

      await auditLog(
        {
          actorId: auth.user.id,
          actionType: "LOAN_COLLECTED_ISSUED",
          entityType: "LoanReservation",
          entityId: loan.id,
          summary: `Issued ${existing.bookCopy.copyId} to ${existing.borrower.name} (${existing.borrower.matricNo}). Physical USM Matric Card verified by ${auth.user.name}. Deposit ${deposit.referenceId} (${formatRM(deposit.amountSen)}) CONFIRMED; due ${formatDate(dueDate)} (no renewals in v1).`,
        },
        tx
      );

      return { loan, deposit };
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Collect loan error:", error);
    return NextResponse.json(
      { error: "Unable to issue book right now." },
      { status: 500 }
    );
  }
}
