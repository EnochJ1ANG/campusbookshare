import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if (auth.response) return auth.response;

  const { id } = await context.params;
  const user = auth.user;

  const thread = await prisma.messageThread.findUnique({
    where: { id },
    select: {
      id: true,
      participantAId: true,
      participantBId: true,
    },
  });

  if (!thread) {
    return NextResponse.json({ error: "Thread not found." }, { status: 404 });
  }

  const isParticipant =
    thread.participantAId === user.id || thread.participantBId === user.id;
  if (!isParticipant && user.role !== Role.ADMIN) {
    return NextResponse.json(
      { error: "Access denied. You are not a participant in this conversation." },
      { status: 403 }
    );
  }

  let markedCount = 0;
  if (isParticipant) {
    const result = await prisma.directMessage.updateMany({
      where: {
        threadId: thread.id,
        senderId: { not: user.id },
        isRead: false,
      },
      data: { isRead: true },
    });
    markedCount = result.count;
  }

  return NextResponse.json(
    { ok: true, markedCount },
    { headers: { "Cache-Control": "no-store" } }
  );
}
