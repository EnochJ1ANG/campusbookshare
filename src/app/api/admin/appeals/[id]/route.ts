import { NextResponse } from "next/server";
import { AppealStatus, NotificationType, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { requireApiAuth } from "@/lib/auth";
import { adminAppealDecisionSchema } from "@/lib/constraints";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(Role.ADMIN);
  if (auth.response) return auth.response;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = adminAppealDecisionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid decision payload." },
        { status: 400 }
      );
    }

    const existing = await prisma.appeal.findUnique({
      where: { id },
      include: { user: { select: { id: true, name: true, matricNo: true } } },
    });
    if (!existing) {
      return NextResponse.json({ error: "Appeal not found." }, { status: 404 });
    }
    if (existing.status !== AppealStatus.PENDING) {
      return NextResponse.json(
        { error: "This appeal has already been reviewed." },
        { status: 400 }
      );
    }

    const approved = parsed.data.decision === "APPROVED";
    const resetNoShows = approved && parsed.data.resetNoShows !== false;

    const updated = await prisma.$transaction(async (tx) => {
      const appeal = await tx.appeal.update({
        where: { id },
        data: {
          status: approved ? AppealStatus.APPROVED : AppealStatus.REJECTED,
          adminNotes: parsed.data.adminNotes,
          reviewedAt: new Date(),
        },
      });

      if (approved) {
        await tx.user.update({
          where: { id: existing.userId },
          data: {
            restrictedUntil: null,
            isRestrictedList: false,
            restrictionReason: null,
            ...(resetNoShows ? { noShowCount60d: 0 } : {}),
          },
        });
      }

      await tx.notification.create({
        data: {
          userId: existing.userId,
          type: NotificationType.RESTRICTION,
          title: approved ? "Appeal Approved" : "Appeal Rejected",
          message: approved
            ? `Your appeal has been approved. Restrictions have been cleared. Admin note: ${parsed.data.adminNotes}`
            : `Your appeal was rejected. Admin note: ${parsed.data.adminNotes}`,
        },
      });

      await auditLog(
        {
          actorId: auth.user.id,
          actionType: approved ? "APPEAL_APPROVED" : "APPEAL_REJECTED",
          entityType: "Appeal",
          entityId: appeal.id,
          summary: `${approved ? "Approved" : "Rejected"} appeal for ${existing.user.name} (${existing.user.matricNo}): ${parsed.data.adminNotes}`,
        },
        tx
      );

      return appeal;
    });

    return NextResponse.json({ appeal: updated });
  } catch (error) {
    console.error("Appeal review error:", error);
    return NextResponse.json(
      { error: "Unable to process appeal decision." },
      { status: 500 }
    );
  }
}
