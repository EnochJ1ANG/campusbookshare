import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { CAMPUS_OTP_TTL_MINUTES } from "@/lib/constraints";

export async function POST() {
  const auth = await requireApiAuth(Role.STUDENT);
  if (auth.response) return auth.response;

  try {
    const user = await prisma.user.findUnique({
      where: { id: auth.user.id },
      select: { id: true, email: true, isCampusVerified: true },
    });

    if (!user) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }
    if (user.isCampusVerified) {
      return NextResponse.json(
        { error: "Your USM campus identity is already verified." },
        { status: 400 }
      );
    }

    const code = crypto.randomInt(100000, 1000000).toString();
    const expiresAt = new Date(Date.now() + CAMPUS_OTP_TTL_MINUTES * 60 * 1000);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        campusOtpCode: code,
        campusOtpExpiresAt: expiresAt,
      },
    });

    return NextResponse.json({
      ok: true,
      simulatedOtp: {
        code,
        expiresAt: expiresAt.toISOString(),
        recipientEmail: user.email,
      },
    });
  } catch (error) {
    console.error("Resend campus OTP error:", error);
    return NextResponse.json(
      { error: "Unable to resend OTP code right now." },
      { status: 500 }
    );
  }
}
