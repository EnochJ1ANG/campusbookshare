import { NextResponse } from "next/server";
import {
  CopyStatus,
  DepositStatus,
  NotificationType,
  Role,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { requireApiAuth } from "@/lib/auth";
import { adminDepositActionSchema } from "@/lib/constraints";
import { formatRM } from "@/lib/format";

class DepositActionError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(Role.ADMIN);
  if (auth.response) return auth.response;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = adminDepositActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid deposit action." },
        { status: 400 }
      );
    }

    const { action, notes, nextCopyStatus } = parsed.data;

    const existing = await prisma.deposit.findUnique({
      where: { id },
      include: {
        borrower: { select: { id: true, name: true, matricNo: true } },
        loan: {
          include: {
            bookCopy: {
              select: { id: true, copyId: true, title: true, status: true, ownerId: true },
            },
          },
        },
      },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Simulated deposit record not found." },
        { status: 404 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (action === "CONFIRM") {
        if (existing.status !== DepositStatus.REQUIRED) {
          throw new DepositActionError(
            `Only REQUIRED deposits can be confirmed (current: ${existing.status}).`,
            400
          );
        }
        const deposit = await tx.deposit.update({
          where: { id },
          data: {
            status: DepositStatus.CONFIRMED,
            notes: notes || "Simulated deposit confirmed by administrator.",
          },
        });
        await tx.notification.create({
          data: {
            userId: existing.borrowerId,
            type: NotificationType.SYSTEM,
            title: `Deposit Confirmed: ${deposit.referenceId}`,
            message: `Simulated deposit ${deposit.referenceId} (${formatRM(deposit.amountSen)}) for ${existing.loan.bookCopy.copyId} is now CONFIRMED.`,
          },
        });
        await auditLog(
          {
            actorId: auth.user.id,
            actionType: "DEPOSIT_CONFIRMED",
            entityType: "Deposit",
            entityId: deposit.id,
            summary: `Confirmed simulated deposit ${deposit.referenceId} (${formatRM(deposit.amountSen)}) for ${existing.borrower.matricNo} (${existing.loan.bookCopy.copyId}).`,
          },
          tx
        );
        return deposit;
      }

      if (action === "MARK_REFUND_PENDING") {
        if (existing.status !== DepositStatus.CONFIRMED) {
          throw new DepositActionError(
            `Only CONFIRMED deposits can be queued for refund (current: ${existing.status}).`,
            400
          );
        }
        const deposit = await tx.deposit.update({
          where: { id },
          data: {
            status: DepositStatus.REFUND_PENDING,
            notes: notes || "Simulated deposit queued for refund processing.",
          },
        });
        await auditLog(
          {
            actorId: auth.user.id,
            actionType: "DEPOSIT_REFUND_QUEUED",
            entityType: "Deposit",
            entityId: deposit.id,
            summary: `Marked simulated deposit ${deposit.referenceId} (${formatRM(deposit.amountSen)}) as REFUND_PENDING.`,
          },
          tx
        );
        return deposit;
      }

      if (action === "PROCESS_REFUND") {
        if (
          existing.status !== DepositStatus.REFUND_PENDING &&
          existing.status !== DepositStatus.CONFIRMED
        ) {
          throw new DepositActionError(
            `Only REFUND_PENDING or CONFIRMED deposits can be refunded (current: ${existing.status}).`,
            400
          );
        }
        const deposit = await tx.deposit.update({
          where: { id },
          data: {
            status: DepositStatus.REFUNDED,
            notes:
              notes ||
              "Simulated deposit refund processed after return verification (no real funds).",
          },
        });
        await tx.notification.create({
          data: {
            userId: existing.borrowerId,
            type: NotificationType.SYSTEM,
            title: `Deposit Refunded: ${deposit.referenceId}`,
            message: `Your simulated deposit ${deposit.referenceId} (${formatRM(deposit.amountSen)}) for ${existing.loan.bookCopy.copyId} has been marked REFUNDED.`,
          },
        });
        await auditLog(
          {
            actorId: auth.user.id,
            actionType: "DEPOSIT_REFUNDED",
            entityType: "Deposit",
            entityId: deposit.id,
            summary: `Processed simulated refund for ${deposit.referenceId} (${formatRM(deposit.amountSen)}) to ${existing.borrower.matricNo} (${existing.loan.bookCopy.copyId}).`,
          },
          tx
        );
        return deposit;
      }

      // RESOLVE_DISPUTE
      if (!notes || notes.trim().length < 5) {
        throw new DepositActionError(
          "Please enter settlement notes (at least 5 characters) when resolving a dispute.",
          400
        );
      }
      if (
        existing.status !== DepositStatus.REFUND_PENDING &&
        existing.status !== DepositStatus.CONFIRMED &&
        existing.status !== DepositStatus.DISPUTED_SETTLED
      ) {
        throw new DepositActionError(
          `Cannot resolve a dispute for a deposit in status ${existing.status}.`,
          400
        );
      }

      const deposit = await tx.deposit.update({
        where: { id },
        data: {
          status: DepositStatus.DISPUTED_SETTLED,
          notes: notes.trim(),
        },
      });

      if (
        nextCopyStatus &&
        nextCopyStatus !== "KEEP" &&
        existing.loan.bookCopy.status === CopyStatus.UNDER_REVIEW
      ) {
        await tx.bookCopy.update({
          where: { id: existing.loan.bookCopy.id },
          data: {
            status:
              nextCopyStatus === "AVAILABLE"
                ? CopyStatus.AVAILABLE
                : CopyStatus.WITHDRAWN,
            ...(nextCopyStatus === "WITHDRAWN" ? { shelfLocation: null } : {}),
          },
        });
      }

      await tx.notification.createMany({
        data: [
          {
            userId: existing.borrowerId,
            type: NotificationType.SYSTEM,
            title: `Deposit Dispute Settled: ${deposit.referenceId}`,
            message: `Dispute for ${deposit.referenceId} (${formatRM(deposit.amountSen)}, ${existing.loan.bookCopy.copyId}) is settled: ${notes.trim()}`,
          },
          {
            userId: existing.loan.bookCopy.ownerId,
            type: NotificationType.SYSTEM,
            title: `Owner Update — Dispute Settled: ${existing.loan.bookCopy.copyId}`,
            message: `Admin settled the damage review on "${existing.loan.bookCopy.title}": ${notes.trim()}`,
          },
        ],
      });

      await auditLog(
        {
          actorId: auth.user.id,
          actionType: "DEPOSIT_DISPUTE_SETTLED",
          entityType: "Deposit",
          entityId: deposit.id,
          summary: `Resolved dispute on ${deposit.referenceId} (${formatRM(deposit.amountSen)}, ${existing.loan.bookCopy.copyId})${nextCopyStatus && nextCopyStatus !== "KEEP" ? ` and moved copy to ${nextCopyStatus}` : ""}. Notes: ${notes.trim()}`,
        },
        tx
      );

      return deposit;
    });

    return NextResponse.json({ deposit: updated });
  } catch (error) {
    if (error instanceof DepositActionError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    console.error("Deposit action error:", error);
    return NextResponse.json(
      { error: "Unable to update simulated deposit." },
      { status: 500 }
    );
  }
}
