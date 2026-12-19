import { NextResponse } from "next/server";
import { AppealStatus, NotificationType, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { requireApiAuth } from "@/lib/auth";
import { appealSchema } from "@/lib/constraints";

export async function GET() {
  const auth = await requireApiAuth(Role.STUDENT);
  if (auth.response) return auth.response;

  const appeals = await prisma.appeal.findMany({
    where: { userId: auth.user.id },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ appeals });
}

export async function POST(request: Request) {
  const auth = await requireApiAuth(Role.STUDENT);
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = appealSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid appeal reason." },
        { status: 400 }
      );
    }

    const user = auth.user;
    const isTemporarilyRestricted = Boolean(
      user.restrictedUntil && user.restrictedUntil.getTime() > Date.now()
    );
    const canAppeal =
      isTemporarilyRestricted || user.isRestrictedList || user.noShowCount60d > 0;

    if (!canAppeal) {
      return NextResponse.json(
        {
          error:
            "Appeals are only available if your account is restricted or has a recorded no-show.",
        },
        { status: 400 }
      );
    }

    const existingPending = await prisma.appeal.findFirst({
      where: { userId: user.id, status: AppealStatus.PENDING },
    });
    if (existingPending) {
      return NextResponse.json(
        { error: "You already have a pending appeal awaiting admin review." },
        { status: 409 }
      );
    }

    const admins = await prisma.user.findMany({
      where: { role: Role.ADMIN },
      select: { id: true },
    });

    const appeal = await prisma.$transaction(async (tx) => {
      const created = await tx.appeal.create({
        data: {
          userId: user.id,
          reason: parsed.data.reason,
          status: AppealStatus.PENDING,
        },
      });

      if (admins.length > 0) {
        await tx.notification.createMany({
          data: admins.map((admin) => ({
            userId: admin.id,
            type: NotificationType.RESTRICTION,
            title: `New Appeal Submitted (${user.matricNo})`,
            message: `${user.name} submitted a restriction/no-show appeal for review.`,
          })),
        });
      }

      await auditLog(
        {
          actorId: user.id,
          actionType: "APPEAL_SUBMITTED",
          entityType: "Appeal",
          entityId: created.id,
          summary: `${user.name} (${user.matricNo}) submitted an appeal for admin review.`,
        },
        tx
      );

      return created;
    });

    return NextResponse.json({ appeal }, { status: 201 });
  } catch (error) {
    console.error("Appeal submission error:", error);
    return NextResponse.json(
      { error: "Unable to submit appeal." },
      { status: 500 }
    );
  }
}
