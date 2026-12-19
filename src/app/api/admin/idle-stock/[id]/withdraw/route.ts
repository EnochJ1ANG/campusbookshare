import { NextResponse } from "next/server";
import {
  CopyStatus,
  NotificationType,
  OwnerConsentAction,
  Role,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { requireApiAuth } from "@/lib/auth";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(Role.ADMIN);
  if (auth.response) return auth.response;

  try {
    const { id } = await context.params;
    const book = await prisma.bookCopy.findUnique({
      where: { id },
      include: { owner: { select: { id: true, name: true, matricNo: true } } },
    });
    if (!book) {
      return NextResponse.json({ error: "Book copy not found." }, { status: 404 });
    }
    if (book.status === CopyStatus.WITHDRAWN) {
      return NextResponse.json(
        { error: "This copy is already withdrawn." },
        { status: 400 }
      );
    }

    // Strict business rule: NO automatic disposal.
    const hasWithdrawalConsent =
      (book.ownerConsentAction === OwnerConsentAction.RETRIEVE ||
        book.ownerConsentAction === OwnerConsentAction.DONATE) &&
      book.ownerConsentAt !== null;

    if (!hasWithdrawalConsent) {
      return NextResponse.json(
        {
          error:
            "Automatic disposal is strictly prohibited. A copy can only be withdrawn after the owner explicitly records RETRIEVE or DONATE consent.",
        },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const copy = await tx.bookCopy.update({
        where: { id },
        data: {
          status: CopyStatus.WITHDRAWN,
          shelfLocation: null,
        },
      });

      await tx.notification.create({
        data: {
          userId: book.ownerId,
          type: NotificationType.SYSTEM,
          title: `Book Withdrawn: ${book.copyId}`,
          message: `"${book.title}" has been transitioned to WITHDRAWN in accordance with your recorded consent (${book.ownerConsentAction}). Shelf space has been released.`,
        },
      });

      await auditLog(
        {
          actorId: auth.user.id,
          actionType: "COPY_WITHDRAWN_BY_CONSENT",
          entityType: "BookCopy",
          entityId: copy.id,
          summary: `Withdrew ${copy.copyId} after recorded owner consent (${book.ownerConsentAction}); released shelf "${book.shelfLocation ?? "Unassigned"}".`,
        },
        tx
      );

      return copy;
    });

    return NextResponse.json({ book: updated });
  } catch (error) {
    console.error("Withdraw error:", error);
    return NextResponse.json(
      { error: "Unable to withdraw book copy." },
      { status: 500 }
    );
  }
}
