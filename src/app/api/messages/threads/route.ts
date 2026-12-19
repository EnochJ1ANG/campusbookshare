import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { requireApiAuth } from "@/lib/auth";
import { createThreadSchema } from "@/lib/constraints";

const USER_PUBLIC_SELECT = {
  id: true,
  name: true,
  role: true,
  matricNo: true,
} as const;

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.response) return auth.response;

  const user = auth.user;
  const where =
    user.role === Role.ADMIN
      ? {}
      : {
          OR: [{ participantAId: user.id }, { participantBId: user.id }],
        };

  const threads = await prisma.messageThread.findMany({
    where,
    include: {
      bookCopy: {
        select: { id: true, copyId: true, title: true, status: true },
      },
      loan: {
        select: { id: true, status: true },
      },
      participantA: { select: USER_PUBLIC_SELECT },
      participantB: { select: USER_PUBLIC_SELECT },
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: {
          id: true,
          body: true,
          senderId: true,
          isRead: true,
          createdAt: true,
        },
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  const participantThreadIds = threads
    .filter((t) => t.participantAId === user.id || t.participantBId === user.id)
    .map((t) => t.id);

  const unreadCounts =
    participantThreadIds.length > 0
      ? await prisma.directMessage.groupBy({
          by: ["threadId"],
          where: {
            threadId: { in: participantThreadIds },
            senderId: { not: user.id },
            isRead: false,
          },
          _count: { id: true },
        })
      : [];
  const unreadMap = new Map(unreadCounts.map((row) => [row.threadId, row._count.id]));

  const payload = threads.map((t) => ({
    id: t.id,
    subject: t.subject,
    updatedAt: t.updatedAt,
    createdAt: t.createdAt,
    bookCopy: t.bookCopy,
    loan: t.loan,
    participantA: t.participantA,
    participantB: t.participantB,
    latestMessage: t.messages[0] ?? null,
    unreadCount: unreadMap.get(t.id) ?? 0,
  }));

  return NextResponse.json(
    { threads: payload },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = createThreadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid message thread request." },
        { status: 400 }
      );
    }

    const user = auth.user;
    const { bookCopyId, loanId, initialMessage } = parsed.data;

    // Case 1: Loan-linked thread (borrower <-> Admin)
    if (loanId) {
      const loan = await prisma.loanReservation.findUnique({
        where: { id: loanId },
        include: {
          bookCopy: { select: { id: true, copyId: true, title: true } },
        },
      });
      if (!loan) {
        return NextResponse.json({ error: "Loan not found." }, { status: 404 });
      }
      if (loan.borrowerId !== user.id && user.role !== Role.ADMIN) {
        return NextResponse.json(
          { error: "Access denied. You can only message Admin regarding your own loan." },
          { status: 403 }
        );
      }

      const admin =
        user.role === Role.ADMIN
          ? user
          : await prisma.user.findFirst({
              where: { role: Role.ADMIN },
              orderBy: { createdAt: "asc" },
              select: USER_PUBLIC_SELECT,
            });
      if (!admin) {
        return NextResponse.json(
          { error: "No administrator account available for messaging." },
          { status: 500 }
        );
      }

      const existing = await prisma.messageThread.findFirst({
        where: {
          loanId: loan.id,
          OR: [
            { participantAId: loan.borrowerId, participantBId: admin.id },
            { participantAId: admin.id, participantBId: loan.borrowerId },
          ],
        },
      });

      if (existing) {
        if (initialMessage) {
          await prisma.$transaction(async (tx) => {
            await tx.directMessage.create({
              data: {
                threadId: existing.id,
                senderId: user.id,
                body: initialMessage,
                isRead: false,
              },
            });
            await tx.messageThread.update({
              where: { id: existing.id },
              data: { updatedAt: new Date() },
            });
          });
        }
        return NextResponse.json({ thread: existing, created: false });
      }

      const created = await prisma.$transaction(async (tx) => {
        const thread = await tx.messageThread.create({
          data: {
            bookCopyId: loan.bookCopy.id,
            loanId: loan.id,
            participantAId: loan.borrowerId,
            participantBId: admin.id,
            subject: `Loan Inquiry — ${loan.bookCopy.copyId}`,
          },
        });
        if (initialMessage) {
          await tx.directMessage.create({
            data: {
              threadId: thread.id,
              senderId: user.id,
              body: initialMessage,
              isRead: false,
            },
          });
        }
        await auditLog(
          {
            actorId: user.id,
            actionType: "MESSAGE_THREAD_CREATED",
            entityType: "MessageThread",
            entityId: thread.id,
            summary: `Opened loan-linked message thread for ${loan.bookCopy.copyId}.`,
          },
          tx
        );
        return thread;
      });

      return NextResponse.json({ thread: created, created: true }, { status: 201 });
    }

    // Case 2: Book-linked thread (requester <-> book owner)
    const copy = await prisma.bookCopy.findFirst({
      where: {
        OR: [{ id: bookCopyId }, { copyId: bookCopyId }],
      },
      select: { id: true, copyId: true, title: true, ownerId: true },
    });
    if (!copy) {
      return NextResponse.json({ error: "Book copy not found." }, { status: 404 });
    }
    if (copy.ownerId === user.id) {
      return NextResponse.json(
        { error: "You are the owner of this book copy and cannot start a thread with yourself." },
        { status: 400 }
      );
    }

    const existing = await prisma.messageThread.findFirst({
      where: {
        bookCopyId: copy.id,
        loanId: null,
        OR: [
          { participantAId: user.id, participantBId: copy.ownerId },
          { participantAId: copy.ownerId, participantBId: user.id },
        ],
      },
    });

    if (existing) {
      if (initialMessage) {
        await prisma.$transaction(async (tx) => {
          await tx.directMessage.create({
            data: {
              threadId: existing.id,
              senderId: user.id,
              body: initialMessage,
              isRead: false,
            },
          });
          await tx.messageThread.update({
            where: { id: existing.id },
            data: { updatedAt: new Date() },
          });
        });
      }
      return NextResponse.json({ thread: existing, created: false });
    }

    const created = await prisma.$transaction(async (tx) => {
      const thread = await tx.messageThread.create({
        data: {
          bookCopyId: copy.id,
          participantAId: user.id,
          participantBId: copy.ownerId,
          subject: `Book Inquiry — ${copy.copyId}`,
        },
      });
      if (initialMessage) {
        await tx.directMessage.create({
          data: {
            threadId: thread.id,
            senderId: user.id,
            body: initialMessage,
            isRead: false,
          },
        });
      }
      await auditLog(
        {
          actorId: user.id,
          actionType: "MESSAGE_THREAD_CREATED",
          entityType: "MessageThread",
          entityId: thread.id,
          summary: `Opened book-linked message thread for ${copy.copyId}.`,
        },
        tx
      );
      return thread;
    });

    return NextResponse.json({ thread: created, created: true }, { status: 201 });
  } catch (error) {
    console.error("Create message thread error:", error);
    return NextResponse.json(
      { error: "Unable to create message thread." },
      { status: 500 }
    );
  }
}
