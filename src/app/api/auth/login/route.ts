import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { setSessionCookie } from "@/lib/auth";
import { loginSchema } from "@/lib/constraints";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid login input." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const passwordOk = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!passwordOk) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    await setSessionCookie({
      id: user.id,
      role: user.role,
      email: user.email,
      name: user.name,
      matricNo: user.matricNo,
    });

    await auditLog({
      actorId: user.id,
      actionType: "USER_LOGIN",
      entityType: "User",
      entityId: user.id,
      summary: `${user.name} (${user.role}) signed in.`,
    });

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        matricNo: user.matricNo,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Unable to sign in right now." },
      { status: 500 }
    );
  }
}
