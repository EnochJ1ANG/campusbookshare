import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { unreadNotifications: 0, unreadMessages: 0 },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const [unreadNotifications, unreadMessages] = await Promise.all([
    prisma.notification.count({
      where: { userId: user.id, isRead: false },
    }),
    prisma.directMessage.count({
      where: {
        senderId: { not: user.id },
        isRead: false,
        thread: {
          OR: [{ participantAId: user.id }, { participantBId: user.id }],
        },
      },
    }),
  ]);

  return NextResponse.json(
    { unreadNotifications, unreadMessages },
    { headers: { "Cache-Control": "no-store" } }
  );
}
