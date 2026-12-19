import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { sendMessageSchema } from "@/lib/constraints";

const USER_PUBLIC_SELECT = {
  id: true,
  name: true,
  role: true,
  matricNo: true,
} as const;

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if (auth.response) return auth.response;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = sendMessageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid message." },
        { status: 400 }
      );
    }

    const thread = await prisma.messageThread.findUnique({ where: { id } });
    if (!thread) {
      return NextResponse.json({ error: "Thread not found." }, { status: 404 });
    }

    const user = auth.user;
    const isParticipant =
      thread.participantAId === user.id || thread.participantBId === user.id;
    if (!isParticipant && user.role !== Role.ADMIN) {
      return NextResponse.json(
        { error: "Access denied. You cannot send messages in this conversation." },
        { status: 403 }
      );
    }

    const message = await prisma.$transaction(async (tx) => {
      const created = await tx.directMessage.create({
        data: {
          threadId: thread.id,
          senderId: user.id,
          body: parsed.data.body,
          isRead: false,
        },
        include: {
          sender: { select: USER_PUBLIC_SELECT },
        },
      });
      await tx.messageThread.update({
        where: { id: thread.id },
        data: { updatedAt: new Date() },
      });
      return created;
    });

    return NextResponse.json({ message }, { status: 201 });
  } catch (error) {
    console.error("Send message error:", error);
    return NextResponse.json(
      { error: "Unable to send message." },
      { status: 500 }
    );
  }
}
