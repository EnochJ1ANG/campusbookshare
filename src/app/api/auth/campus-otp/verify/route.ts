import { NextResponse } from "next/server";
import { NotificationType, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { requireApiAuth } from "@/lib/auth";
import { verifyCampusOtpSchema } from "@/lib/constraints";

export async function POST(request: Request) {
  const auth = await requireApiAuth(Role.STUDENT);
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = verifyCampusOtpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Please enter the 6-digit OTP code.",
        },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: auth.user.id },
      select: {
        id: true,
        name: true,
        matricNo: true,
        email: true,
        isCampusVerified: true,
        campusOtpCode: true,
        campusOtpExpiresAt: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }

    if (user.isCampusVerified) {
      return NextResponse.json({ ok: true, alreadyVerified: true });
    }

    if (
      !user.campusOtpCode ||
      !user.campusOtpExpiresAt ||
      user.campusOtpExpiresAt.getTime() < Date.now()
    ) {
      return NextResponse.json(
        {
          error:
            "OTP code has expired. Please request a new simulated OTP.",
        },
        { status: 400 }
      );
    }

    if (parsed.data.code !== user.campusOtpCode) {
      return NextResponse.json(
        {
          error:
            "Invalid 6-digit OTP code. Please check the Simulated USM Student Inbox and try again.",
        },
        { status: 400 }
      );
    }

    const now = new Date();
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: {
          isCampusVerified: true,
          campusOtpCode: null,
          campusOtpExpiresAt: null,
          campusVerifiedAt: now,
        },
      });

      await tx.notification.create({
        data: {
          userId: user.id,
          type: NotificationType.SYSTEM,
          title: "USM Campus Identity Verified",
          message: `Your campus email (${user.email}) and Matric No. (${user.matricNo}) are now verified. Borrowing reservations are unlocked.`,
        },
      });

      await auditLog(
        {
          actorId: user.id,
          actionType: "CAMPUS_IDENTITY_VERIFIED",
          entityType: "User",
          entityId: user.id,
          summary: `Verified USM campus identity for ${user.name} (${user.matricNo}, ${user.email}) via simulated 6-digit email OTP.`,
        },
        tx
      );
    });

    return NextResponse.json({
      ok: true,
      campusVerifiedAt: now.toISOString(),
    });
  } catch (error) {
    console.error("Verify campus OTP error:", error);
    return NextResponse.json(
      { error: "Unable to verify OTP code right now." },
      { status: 500 }
    );
  }
}
