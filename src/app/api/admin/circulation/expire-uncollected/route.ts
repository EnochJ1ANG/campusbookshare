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
import { formatDate } from "@/lib/format";
import { CREDIT_DELTA } from "@/lib/credit";
import { applyCreditScoreChange } from "@/lib/credit-service";

export async function POST() {
  const auth = await requireApiAuth(Role.ADMIN);
  if (auth.response) return auth.response;

  try {
    const now = new Date();
    const expiredCandidates = await prisma.loanReservation.findMany({
      where: {
        status: LoanStatus.RESERVED,
        pickupDeadline: { lt: now },
      },
      include: {
        bookCopy: { select: { id: true, copyId: true, title: true } },
        borrower: { select: { id: true, name: true, matricNo: true, noShowCount60d: true } },
        deposit: true,
      },
      orderBy: { pickupDeadline: "asc" },
    });

    if (expiredCandidates.length === 0) {
      return NextResponse.json({
        expiredCount: 0,
        expiredLoans: [],
        flaggedForRestrictionReview: [],
      });
    }

    const admins = await prisma.user.findMany({
      where: { role: Role.ADMIN },
      select: { id: true },
    });

    const outcome = await prisma.$transaction(async (tx) => {
      const expiredLoans: { id: string; copyId: string; matricNo: string; newNoShowCount: number }[] = [];
      const flaggedMap = new Map<
        string,
        { id: string; name: string; matricNo: string; noShowCount60d: number }
      >();

      for (const loan of expiredCandidates) {
        const flipped = await tx.loanReservation.updateMany({
          where: { id: loan.id, status: LoanStatus.RESERVED },
          data: {
            status: LoanStatus.EXPIRED,
            isUnexcusedNoShow: true,
          },
        });
        if (flipped.count === 0) continue;

        await tx.bookCopy.update({
          where: { id: loan.bookCopy.id },
          data: { status: CopyStatus.AVAILABLE },
        });

        if (loan.deposit) {
          await tx.deposit.update({
            where: { id: loan.deposit.id },
            data: {
              status: DepositStatus.REFUNDED,
              notes: "Reservation expired uncollected; simulated deposit released.",
            },
          });
        }

        const updatedUser = await tx.user.update({
          where: { id: loan.borrowerId },
          data: { noShowCount60d: { increment: 1 } },
          select: { id: true, name: true, matricNo: true, noShowCount60d: true },
        });

        await tx.notification.create({
          data: {
            userId: loan.borrowerId,
            type: NotificationType.RESTRICTION,
            title: `Reservation Expired — Unexcused No-Show (${loan.bookCopy.copyId})`,
            message: `Your reservation for "${loan.bookCopy.title}" expired past the pickup deadline (${formatDate(loan.pickupDeadline)}). Your 60-day unexcused no-show count is now ${updatedUser.noShowCount60d}.`,
          },
        });

        if (updatedUser.noShowCount60d >= 2) {
          flaggedMap.set(updatedUser.id, updatedUser);
          if (admins.length > 0) {
            await tx.notification.createMany({
              data: admins.map((admin) => ({
                userId: admin.id,
                type: NotificationType.RESTRICTION,
                title: `Review 7-Day Restriction: ${updatedUser.matricNo}`,
                message: `${updatedUser.name} now has ${updatedUser.noShowCount60d} unexcused no-shows within 60 days. Review on /admin/users to apply a 7-day borrowing restriction.`,
              })),
            });
          }
        }

        await auditLog(
          {
            actorId: auth.user.id,
            actionType: "RESERVATION_EXPIRED_NOSHOW",
            entityType: "LoanReservation",
            entityId: loan.id,
            summary: `Expired uncollected reservation for ${loan.bookCopy.copyId} (${loan.borrower.matricNo}). Copy released to AVAILABLE; unexcused no-show count incremented to ${updatedUser.noShowCount60d}.`,
          },
          tx
        );

        await applyCreditScoreChange({
          userId: loan.borrowerId,
          actorId: auth.user.id,
          delta: CREDIT_DELTA.NOSHOW_EXPIRY,
          reason: `Unexcused pickup no-show expiry (${loan.bookCopy.copyId})`,
          entityType: "LoanReservation",
          entityId: loan.id,
          tx,
        });

        expiredLoans.push({
          id: loan.id,
          copyId: loan.bookCopy.copyId,
          matricNo: loan.borrower.matricNo,
          newNoShowCount: updatedUser.noShowCount60d,
        });
      }

      return {
        expiredCount: expiredLoans.length,
        expiredLoans,
        flaggedForRestrictionReview: Array.from(flaggedMap.values()),
      };
    });

    return NextResponse.json(outcome);
  } catch (error) {
    console.error("Expire uncollected error:", error);
    return NextResponse.json(
      { error: "Unable to run reservation expiry check." },
      { status: 500 }
    );
  }
}
