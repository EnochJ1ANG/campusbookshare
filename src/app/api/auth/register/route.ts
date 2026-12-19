import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { setSessionCookie } from "@/lib/auth";
import { CAMPUS_OTP_TTL_MINUTES, registerSchema } from "@/lib/constraints";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid registration details.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const matricNo = parsed.data.matricNo.toUpperCase();

    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ email }, { matricNo }],
      },
      select: { email: true, matricNo: true },
    });

    if (existing) {
      const conflictField =
        existing.email === email ? "email address" : "matric number";
      return NextResponse.json(
        { error: `An account with that ${conflictField} already exists.` },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const otpCode = crypto.randomInt(100000, 1000000).toString();
    const otpExpiresAt = new Date(Date.now() + CAMPUS_OTP_TTL_MINUTES * 60 * 1000);

    const user = await prisma.user.create({
      data: {
        name: parsed.data.name,
        matricNo,
        email,
        passwordHash,
        role: Role.STUDENT,
        isCampusVerified: false,
        campusOtpCode: otpCode,
        campusOtpExpiresAt: otpExpiresAt,
        campusVerifiedAt: null,
      },
      select: {
        id: true,
        name: true,
        matricNo: true,
        email: true,
        role: true,
        isCampusVerified: true,
      },
    });

    await setSessionCookie(user);

    await auditLog({
      actorId: user.id,
      actionType: "STUDENT_REGISTERED",
      entityType: "User",
      entityId: user.id,
      summary: `Registered student account ${user.name} (${user.matricNo}, ${user.email}) — pending USM campus OTP verification.`,
    });

    return NextResponse.json(
      {
        user,
        simulatedOtp: {
          code: otpCode,
          expiresAt: otpExpiresAt.toISOString(),
          recipientEmail: email,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json(
      { error: "Unable to create student account." },
      { status: 500 }
    );
  }
}
