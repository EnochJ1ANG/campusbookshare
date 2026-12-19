import { NextResponse } from "next/server";
import { CopyStatus, NotificationType, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { requireApiAuth } from "@/lib/auth";
import { adminIntakeRejectSchema } from "@/lib/constraints";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(Role.ADMIN);
  if (auth.response) return auth.response;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = adminIntakeRejectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Please provide a rejection reason." },
        { status: 400 }
      );
    }

    const existing = await prisma.bookCopy.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Book copy not found." }, { status: 404 });
    }
    if (existing.status !== CopyStatus.PENDING_INSPECTION) {
      return NextResponse.json(
        { error: `Only PENDING_INSPECTION copies can be rejected (current: ${existing.status}).` },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const copy = await tx.bookCopy.update({
        where: { id },
        data: {
          status: CopyStatus.WITHDRAWN,
          shelfLocation: null,
          conditionNotes: `${existing.conditionNotes} [Intake Rejected: ${parsed.data.reason}]`,
        },
      });

      await tx.notification.create({
        data: {
          userId: existing.ownerId,
          type: NotificationType.SYSTEM,
          title: `Submission Not Accepted: ${existing.title}`,
          message: `Your submission was rejected during intake inspection. Reason: ${parsed.data.reason}`,
        },
      });

      await auditLog(
        {
          actorId: auth.user.id,
          actionType: "COPY_INTAKE_REJECTED",
          entityType: "BookCopy",
          entityId: copy.id,
          summary: `Rejected intake submission "${existing.title}" (${existing.copyId}). Reason: ${parsed.data.reason}`,
        },
        tx
      );

      return copy;
    });

    return NextResponse.json({ book: updated });
  } catch (error) {
    console.error("Reject intake error:", error);
    return NextResponse.json(
      { error: "Unable to reject submission." },
      { status: 500 }
    );
  }
}
