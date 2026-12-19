import { NextResponse } from "next/server";
import { NotificationType, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { requireApiAuth } from "@/lib/auth";
import {
  adminRestrictionActionSchema,
  RESTRICTION_DAYS_FOR_NOSHOW,
} from "@/lib/constraints";
import { addCalendarDays, formatDate } from "@/lib/format";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(Role.ADMIN);
  if (auth.response) return auth.response;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = adminRestrictionActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid restriction action." },
        { status: 400 }
      );
    }

    const target = await prisma.user.findUnique({ where: { id } });
    if (!target || target.role !== Role.STUDENT) {
      return NextResponse.json(
        { error: "Student account not found." },
        { status: 404 }
      );
    }

    const { action, reason, isRestrictedList } = parsed.data;
    const now = new Date();

    const updated = await prisma.$transaction(async (tx) => {
      if (action === "INCREMENT_NO_SHOW") {
        const nextCount = target.noShowCount60d + 1;
        const user = await tx.user.update({
          where: { id },
          data: { noShowCount60d: nextCount },
          select: {
            id: true,
            name: true,
            matricNo: true,
            noShowCount60d: true,
            restrictedUntil: true,
            isRestrictedList: true,
            restrictionReason: true,
          },
        });
        await auditLog(
          {
            actorId: auth.user.id,
            actionType: "USER_NOSHOW_RECORDED",
            entityType: "User",
            entityId: id,
            summary: `Recorded unexcused no-show for ${target.name} (${target.matricNo}). 60-day count is now ${nextCount}.${reason ? ` Note: ${reason}` : ""}`,
          },
          tx
        );
        return user;
      }

      if (action === "RESET_NO_SHOW") {
        const user = await tx.user.update({
          where: { id },
          data: { noShowCount60d: 0 },
          select: {
            id: true,
            name: true,
            matricNo: true,
            noShowCount60d: true,
            restrictedUntil: true,
            isRestrictedList: true,
            restrictionReason: true,
          },
        });
        await auditLog(
          {
            actorId: auth.user.id,
            actionType: "USER_NOSHOW_RESET",
            entityType: "User",
            entityId: id,
            summary: `Reset 60-day no-show count to 0 for ${target.name} (${target.matricNo}).`,
          },
          tx
        );
        return user;
      }

      if (action === "APPLY_7D_RESTRICTION") {
        if (target.noShowCount60d < 2) {
          throw new Error(
            "NOSHOW_THRESHOLD:At least 2 unexcused no-shows within 60 days are required before applying the 7-day restriction."
          );
        }
        const finalReason =
          reason && reason.length >= 3
            ? reason
            : `2+ unexcused pickup no-shows within 60 days (${target.noShowCount60d} recorded)`;
        const restrictedUntil = addCalendarDays(now, RESTRICTION_DAYS_FOR_NOSHOW);

        const user = await tx.user.update({
          where: { id },
          data: {
            restrictedUntil,
            restrictionReason: finalReason,
          },
          select: {
            id: true,
            name: true,
            matricNo: true,
            noShowCount60d: true,
            restrictedUntil: true,
            isRestrictedList: true,
            restrictionReason: true,
          },
        });

        await tx.notification.create({
          data: {
            userId: id,
            type: NotificationType.RESTRICTION,
            title: "7-Day Borrowing Restriction Applied",
            message: `Your borrowing privileges are restricted until ${formatDate(restrictedUntil)}. Reason: ${finalReason}. You may submit an appeal from your account page.`,
          },
        });

        await auditLog(
          {
            actorId: auth.user.id,
            actionType: "USER_RESTRICTED_7D",
            entityType: "User",
            entityId: id,
            summary: `Applied 7-day borrowing restriction to ${target.name} (${target.matricNo}) until ${formatDate(restrictedUntil)}. Reason: ${finalReason}`,
          },
          tx
        );
        return user;
      }

      if (action === "CLEAR_RESTRICTION") {
        const user = await tx.user.update({
          where: { id },
          data: {
            restrictedUntil: null,
            restrictionReason: target.isRestrictedList ? target.restrictionReason : null,
          },
          select: {
            id: true,
            name: true,
            matricNo: true,
            noShowCount60d: true,
            restrictedUntil: true,
            isRestrictedList: true,
            restrictionReason: true,
          },
        });

        await tx.notification.create({
          data: {
            userId: id,
            type: NotificationType.RESTRICTION,
            title: "Temporary Borrowing Restriction Cleared",
            message: "Your temporary 7-day borrowing restriction has been lifted by an administrator.",
          },
        });

        await auditLog(
          {
            actorId: auth.user.id,
            actionType: "USER_RESTRICTION_CLEARED",
            entityType: "User",
            entityId: id,
            summary: `Cleared temporary restriction for ${target.name} (${target.matricNo}).`,
          },
          tx
        );
        return user;
      }

      // SET_RESTRICTED_LIST
      const nextFlag = Boolean(isRestrictedList);
      if (nextFlag && (!reason || reason.trim().length < 5)) {
        throw new Error(
          "REASON_REQUIRED:Please provide a clear reason (at least 5 characters) when adding a student to the non-public restricted list."
        );
      }

      const nextReason = nextFlag ? reason!.trim() : target.restrictedUntil ? target.restrictionReason : null;
      const user = await tx.user.update({
        where: { id },
        data: {
          isRestrictedList: nextFlag,
          restrictionReason: nextReason,
        },
        select: {
          id: true,
          name: true,
          matricNo: true,
          noShowCount60d: true,
          restrictedUntil: true,
          isRestrictedList: true,
          restrictionReason: true,
        },
      });

      await tx.notification.create({
        data: {
          userId: id,
          type: NotificationType.RESTRICTION,
          title: nextFlag
            ? "Account Placed on Restricted Borrowing List"
            : "Removed from Restricted Borrowing List",
          message: nextFlag
            ? `Your borrowing account has been placed on the restricted list. Reason: ${nextReason}. You may submit an appeal via /account.`
            : "Your account has been removed from the restricted borrowing list.",
        },
      });

      await auditLog(
        {
          actorId: auth.user.id,
          actionType: "USER_RESTRICTED_LIST_UPDATED",
          entityType: "User",
          entityId: id,
          summary: nextFlag
            ? `Added ${target.name} (${target.matricNo}) to non-public restricted list: ${nextReason}`
            : `Removed ${target.name} (${target.matricNo}) from non-public restricted list.`,
        },
        tx
      );
      return user;
    });

    return NextResponse.json({ user: updated });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message.startsWith("NOSHOW_THRESHOLD:")) {
        return NextResponse.json(
          { error: error.message.replace("NOSHOW_THRESHOLD:", "") },
          { status: 400 }
        );
      }
      if (error.message.startsWith("REASON_REQUIRED:")) {
        return NextResponse.json(
          { error: error.message.replace("REASON_REQUIRED:", "") },
          { status: 400 }
        );
      }
    }
    console.error("Restriction update error:", error);
    return NextResponse.json(
      { error: "Unable to update student restriction." },
      { status: 500 }
    );
  }
}
