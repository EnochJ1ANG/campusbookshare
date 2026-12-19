import { NextResponse } from "next/server";
import {
  CopyStatus,
  NotificationType,
  OwnerConsentAction,
  Role,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { requireApiAuth } from "@/lib/auth";
import { ownerConsentSchema } from "@/lib/constraints";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(Role.STUDENT);
  if (auth.response) return auth.response;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = ownerConsentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid consent action." },
        { status: 400 }
      );
    }

    const book = await prisma.bookCopy.findUnique({ where: { id } });
    if (!book) {
      return NextResponse.json({ error: "Book copy not found." }, { status: 404 });
    }
    if (book.ownerId !== auth.user.id) {
      return NextResponse.json(
        { error: "Only the registered owner of this book copy can record consent." },
        { status: 403 }
      );
    }
    if (book.status !== CopyStatus.AVAILABLE) {
      return NextResponse.json(
        {
          error: `Owner consent actions can only be recorded while the copy is AVAILABLE (current: ${book.status}).`,
        },
        { status: 400 }
      );
    }

    const now = new Date();
    const action = parsed.data.action;

    const admins = await prisma.user.findMany({
      where: { role: Role.ADMIN },
      select: { id: true },
    });

    const updated = await prisma.$transaction(async (tx) => {
      if (action === "RENEW_STORAGE") {
        const copy = await tx.bookCopy.update({
          where: { id },
          data: {
            ownerConsentAction: OwnerConsentAction.RENEW_STORAGE,
            ownerConsentAt: now,
            idleFlaggedAt: null,
            idleNoticeDeadline: null,
          },
        });

        if (admins.length > 0) {
          await tx.notification.createMany({
            data: admins.map((admin) => ({
              userId: admin.id,
              type: NotificationType.SYSTEM,
              title: `Owner Renewed Storage: ${copy.copyId}`,
              message: `${auth.user.name} chose RENEW_STORAGE for "${copy.title}". The 90-day idle clock has restarted.`,
            })),
          });
        }

        await auditLog(
          {
            actorId: auth.user.id,
            actionType: "OWNER_CONSENT_RENEW_STORAGE",
            entityType: "BookCopy",
            entityId: copy.id,
            summary: `Owner ${auth.user.name} renewed storage for ${copy.copyId}; idle-stock notice cleared.`,
          },
          tx
        );

        return copy;
      }

      // RETRIEVE or DONATE -> transitions to WITHDRAWN and frees shelf
      const prevShelf = book.shelfLocation;
      const copy = await tx.bookCopy.update({
        where: { id },
        data: {
          ownerConsentAction: action as OwnerConsentAction,
          ownerConsentAt: now,
          status: CopyStatus.WITHDRAWN,
          shelfLocation: null,
        },
      });

      if (admins.length > 0) {
        await tx.notification.createMany({
          data: admins.map((admin) => ({
            userId: admin.id,
            type: NotificationType.SYSTEM,
            title: `Owner Withdrawal Consent (${action}): ${copy.copyId}`,
            message: `${auth.user.name} recorded ${action} consent for "${copy.title}". Status set to WITHDRAWN and shelf "${prevShelf ?? "Unassigned"}" freed.`,
          })),
        });
      }

      await auditLog(
        {
          actorId: auth.user.id,
          actionType: "OWNER_CONSENT_WITHDRAWAL",
          entityType: "BookCopy",
          entityId: copy.id,
          summary: `Owner ${auth.user.name} recorded ${action} consent for ${copy.copyId}; status transitioned to WITHDRAWN and shelf "${prevShelf ?? "Unassigned"}" freed.`,
        },
        tx
      );

      return copy;
    });

    return NextResponse.json({ book: updated });
  } catch (error) {
    console.error("Owner consent error:", error);
    return NextResponse.json(
      { error: "Unable to record owner consent." },
      { status: 500 }
    );
  }
}
