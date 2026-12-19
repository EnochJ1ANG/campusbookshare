import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { T } from "@/lib/i18n";
import { MessagesClient } from "@/components/MessagesClient";

export const dynamic = "force-dynamic";

const USER_PUBLIC_SELECT = {
  id: true,
  name: true,
  role: true,
  matricNo: true,
} as const;

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ thread?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/messages");
  }

  const params = await searchParams;
  const where =
    user.role === "ADMIN"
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
  const unreadMap = new Map(unreadCounts.map((r) => [r.threadId, r._count.id]));

  const summaries = threads.map((th) => ({
    id: th.id,
    subject: th.subject,
    updatedAt: th.updatedAt.toISOString(),
    bookCopy: th.bookCopy,
    loan: th.loan,
    participantA: th.participantA,
    participantB: th.participantB,
    latestMessage: th.messages[0]
      ? {
          id: th.messages[0].id,
          body: th.messages[0].body,
          senderId: th.messages[0].senderId,
          isRead: th.messages[0].isRead,
          createdAt: th.messages[0].createdAt.toISOString(),
        }
      : null,
    unreadCount: unreadMap.get(th.id) ?? 0,
  }));

  const requestedId =
    params.thread && summaries.some((s) => s.id === params.thread)
      ? params.thread
      : summaries[0]?.id ?? null;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          <T k="msg.title" />
        </h2>
        <p className="text-sm text-slate-600">
          <T k="msg.subtitle" />
        </p>
      </div>

      <MessagesClient
        currentUserId={user.id}
        initialThreads={summaries}
        initialSelectedThreadId={requestedId}
      />
    </div>
  );
}
