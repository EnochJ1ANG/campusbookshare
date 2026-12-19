import { NextResponse } from "next/server";
import {
  CopyStatus,
  EmailOutboxType,
  NotificationType,
  OwnerConsentAction,
  Role,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { requireApiAuth } from "@/lib/auth";
import {
  getIdleDays,
  IDLE_NOTICE_DAYS,
  isBookIdleCandidate,
} from "@/lib/constraints";
import { addCalendarDays, formatDate } from "@/lib/format";
import {
  buildIdleNoticeEmail,
  getMytCalendarDayStart,
  sendCampusEmail,
} from "@/lib/mailer";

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
      include: {
        owner: { select: { id: true, name: true, matricNo: true, email: true } },
      },
    });
    if (!book) {
      return NextResponse.json({ error: "Book copy not found." }, { status: 404 });
    }
    if (book.status !== CopyStatus.AVAILABLE) {
      return NextResponse.json(
        { error: "Only AVAILABLE copies can be flagged for idle-stock review." },
        { status: 400 }
      );
    }
    if (!isBookIdleCandidate(book)) {
      return NextResponse.json(
        {
          error: `This copy has only been idle for ${getIdleDays(book)} days (minimum 90 days required).`,
        },
        { status: 400 }
      );
    }

    const now = new Date();
    const deadline = addCalendarDays(now, IDLE_NOTICE_DAYS);
    const idleDays = getIdleDays(book);

    const updated = await prisma.$transaction(async (tx) => {
      const copy = await tx.bookCopy.update({
        where: { id },
        data: {
          idleFlaggedAt: now,
          idleNoticeDeadline: deadline,
          ownerConsentAction: OwnerConsentAction.NONE,
          ownerConsentAt: null,
        },
      });

      await tx.notification.create({
        data: {
          userId: book.ownerId,
          type: NotificationType.IDLE_NOTICE,
          title: `14-Day Idle-Stock Notice: ${book.copyId}`,
          message: `"${book.title}" has had no loans for ${idleDays} days. Please visit /my-books by ${formatDate(deadline)} to choose Renew Storage, Arrange Retrieval, or Donate. No book is ever disposed of automatically.`,
        },
      });

      await auditLog(
        {
          actorId: auth.user.id,
          actionType: "COPY_FLAGGED_IDLE",
          entityType: "BookCopy",
          entityId: copy.id,
          summary: `Flagged ${copy.copyId} as idle (${idleDays} days) and notified ${book.owner.name} with 14-day consent window ending ${formatDate(deadline)}.`,
        },
        tx
      );

      return copy;
    });

    // Dispatch out-of-band IDLE_NOTICE email (deduplicated per MYT calendar day)
    const startOfDay = getMytCalendarDayStart(now);
    const existingIdleEmail = await prisma.emailOutbox.findFirst({
      where: {
        userId: book.ownerId,
        type: EmailOutboxType.IDLE_NOTICE,
        subject: { contains: book.copyId },
        createdAt: { gte: startOfDay },
      },
      select: { id: true },
    });

    if (!existingIdleEmail) {
      const emailContent = buildIdleNoticeEmail({
        ownerName: book.owner.name,
        bookTitle: book.title,
        copyId: book.copyId,
        idleDays,
        deadline,
      });
      await sendCampusEmail({
        userId: book.ownerId,
        loanId: null,
        toEmail: book.owner.email,
        type: EmailOutboxType.IDLE_NOTICE,
        subject: emailContent.subject,
        bodyText: emailContent.bodyText,
      });
    }

    return NextResponse.json({ book: updated });
  } catch (error) {
    console.error("Flag idle error:", error);
    return NextResponse.json(
      { error: "Unable to flag book as idle." },
      { status: 500 }
    );
  }
}
