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
import { formatRM } from "@/lib/format";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(Role.STUDENT);
  if (auth.response) return auth.response;

  try {
    const { id } = await context.params;

    const existing = await prisma.loanReservation.findUnique({
      where: { id },
      include: {
        bookCopy: { select: { id: true, copyId: true, title: true } },
        deposit: true,
      },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Reservation not found." },
        { status: 404 }
      );
    }
    if (existing.borrowerId !== auth.user.id) {
      return NextResponse.json(
        { error: "You can only cancel your own reservations." },
        { status: 403 }
      );
    }
    if (existing.status !== LoanStatus.RESERVED) {
      return NextResponse.json(
        {
          error: `Only RESERVED items can be cancelled before pickup (current status: ${existing.status}).`,
        },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const loan = await tx.loanReservation.update({
        where: { id },
        data: {
          status: LoanStatus.EXPIRED,
          isUnexcusedNoShow: false,
        },
      });

      await tx.bookCopy.update({
        where: { id: existing.bookCopy.id },
        data: { status: CopyStatus.AVAILABLE },
      });

      let deposit = existing.deposit;
      if (existing.deposit) {
        deposit = await tx.deposit.update({
          where: { id: existing.deposit.id },
          data: {
            status: DepositStatus.REFUNDED,
            notes:
              "Reservation cancelled by student prior to pickup; simulated deposit released/refunded.",
          },
        });
      }

      await tx.notification.create({
        data: {
          userId: auth.user.id,
          type: NotificationType.SYSTEM,
          title: `Reservation Cancelled: ${existing.bookCopy.copyId}`,
          message: `Your reservation for "${existing.bookCopy.title}" was cancelled. The copy is back to AVAILABLE and no no-show was recorded.`,
        },
      });

      await auditLog(
        {
          actorId: auth.user.id,
          actionType: "LOAN_RESERVATION_CANCELLED",
          entityType: "LoanReservation",
          entityId: loan.id,
          summary: `${auth.user.name} (${auth.user.matricNo}) cancelled reservation for ${existing.bookCopy.copyId}; copy released to AVAILABLE${existing.deposit ? ` and deposit ${existing.deposit.referenceId} (${formatRM(existing.deposit.amountSen)}) refunded` : ""}.`,
        },
        tx
      );

      return { loan, deposit };
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Cancel reservation error:", error);
    return NextResponse.json(
      { error: "Unable to cancel reservation." },
      { status: 500 }
    );
  }
}
