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
import { checkBorrowingEligibility } from "@/lib/eligibility";
import { calculateDiscountedDeposit } from "@/lib/credit";
import { generateNextDepositRef } from "@/lib/circulation";
import { PICKUP_OPERATING_DAYS, reserveBookSchema } from "@/lib/constraints";
import { addOperatingDays, formatDate, formatRM } from "@/lib/format";

class ReserveError extends Error {
  status: number;
  reasons?: unknown;
  constructor(message: string, status: number, reasons?: unknown) {
    super(message);
    this.status = status;
    this.reasons = reasons;
  }
}

export async function POST(request: Request) {
  const auth = await requireApiAuth(Role.STUDENT);
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = reserveBookSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid reservation request." },
        { status: 400 }
      );
    }

    const user = auth.user;
    const result = await prisma.$transaction(async (tx) => {
      // 1. Locate book copy first so high-risk value limits can be checked inside eligibility
      const copy = await tx.bookCopy.findFirst({
        where: {
          OR: [{ id: parsed.data.bookCopyId }, { copyId: parsed.data.bookCopyId }],
        },
      });
      if (!copy) {
        throw new ReserveError("Book copy not found.", 404);
      }

      // 2. Run Module 1 eligibility engine INSIDE transaction (including High-Risk > RM 100 check)
      const eligibility = await checkBorrowingEligibility(
        user.id,
        { approvedValueSen: copy.approvedValueSen, copyId: copy.copyId },
        tx
      );
      if (!eligibility) {
        throw new ReserveError("Student account not found.", 404);
      }
      if (!eligibility.eligible) {
        throw new ReserveError(
          eligibility.reasons[0]?.message ??
            "Your account is currently not eligible to reserve books.",
          400,
          eligibility.reasons
        );
      }

      if (copy.ownerId === user.id) {
        throw new ReserveError(
          "You cannot reserve a book that you own and submitted.",
          400
        );
      }
      if (copy.status !== CopyStatus.AVAILABLE) {
        throw new ReserveError(
          `Only AVAILABLE books can be reserved (current status: ${copy.status}).`,
          409
        );
      }

      // 3. Atomic conditional status flip to prevent race conditions
      const locked = await tx.bookCopy.updateMany({
        where: { id: copy.id, status: CopyStatus.AVAILABLE },
        data: { status: CopyStatus.RESERVED },
      });
      if (locked.count !== 1) {
        throw new ReserveError(
          "This book was just reserved by another student. Please refresh the page.",
          409
        );
      }

      // 4. Create LoanReservation with 2 operating-day pickup deadline (skips Sat/Sun)
      const now = new Date();
      const pickupDeadline = addOperatingDays(now, PICKUP_OPERATING_DAYS);

      const loan = await tx.loanReservation.create({
        data: {
          copyId: copy.id,
          borrowerId: user.id,
          status: LoanStatus.RESERVED,
          reservedAt: now,
          pickupDeadline,
        },
      });

      // 5. Auto-create linked simulated Deposit (Module 4) with credit-tier discount
      const depositCalc = calculateDiscountedDeposit(
        copy.approvedValueSen,
        eligibility.creditScore
      );
      const referenceId = await generateNextDepositRef(tx, now);
      const depositNotes =
        depositCalc.discountPercent > 0
          ? `Simulated deposit (${depositCalc.tier.tier} tier: ${depositCalc.discountPercent}% upfront discount off ${formatRM(depositCalc.baseValueSen)}). Full replacement liability remains ${formatRM(depositCalc.baseValueSen)} if lost or damaged.`
          : `Simulated deposit (${depositCalc.tier.tier} tier: 0% discount, 100% payable). Full replacement liability: ${formatRM(depositCalc.baseValueSen)}.`;

      const deposit = await tx.deposit.create({
        data: {
          loanId: loan.id,
          borrowerId: user.id,
          baseValueSen: depositCalc.baseValueSen,
          discountPercent: depositCalc.discountPercent,
          amountSen: depositCalc.amountSen,
          referenceId,
          status: DepositStatus.REQUIRED,
          notes: depositNotes,
        },
      });

      // 6. Notify borrower & write AuditLog
      await tx.notification.create({
        data: {
          userId: user.id,
          type: NotificationType.SYSTEM,
          title: `Book Reserved: ${copy.copyId}`,
          message: `"${copy.title}" is reserved until ${formatDate(pickupDeadline)} (2 operating days). Present simulated Deposit Ref ${referenceId} (${formatRM(depositCalc.amountSen)}${depositCalc.discountPercent > 0 ? `, ${depositCalc.discountPercent}% off ${formatRM(depositCalc.baseValueSen)}` : ""}) at pickup. Full replacement liability remains ${formatRM(depositCalc.baseValueSen)}.`,
        },
      });

      await auditLog(
        {
          actorId: user.id,
          actionType: "LOAN_RESERVED",
          entityType: "LoanReservation",
          entityId: loan.id,
          summary: `${user.name} (${user.matricNo}) reserved ${copy.copyId}. Pickup by ${formatDate(pickupDeadline)}; simulated deposit ${referenceId} (${formatRM(depositCalc.amountSen)}, base ${formatRM(depositCalc.baseValueSen)}, ${depositCalc.discountPercent}% discount, tier ${depositCalc.tier.tier}) REQUIRED.`,
        },
        tx
      );

      return { loan, deposit, copyId: copy.copyId };
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof ReserveError) {
      return NextResponse.json(
        { error: error.message, ...(error.reasons ? { reasons: error.reasons } : {}) },
        { status: error.status }
      );
    }
    console.error("Reserve book error:", error);
    return NextResponse.json(
      { error: "Unable to complete reservation right now." },
      { status: 500 }
    );
  }
}
