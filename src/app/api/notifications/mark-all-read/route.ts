import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";

export async function POST() {
  const auth = await requireApiAuth();
  if (auth.response) return auth.response;

  const result = await prisma.notification.updateMany({
    where: { userId: auth.user.id, isRead: false },
    data: { isRead: true },
  });

  return NextResponse.json({ markedCount: result.count });
}
