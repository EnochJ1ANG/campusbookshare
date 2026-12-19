import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";

export async function PATCH(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if (auth.response) return auth.response;

  const { id } = await context.params;
  const existing = await prisma.notification.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json(
      { error: "Notification not found." },
      { status: 404 }
    );
  }
  if (existing.userId !== auth.user.id) {
    return NextResponse.json(
      { error: "You can only update your own notifications." },
      { status: 403 }
    );
  }

  const notification = await prisma.notification.update({
    where: { id },
    data: { isRead: true },
  });

  return NextResponse.json({ notification });
}
