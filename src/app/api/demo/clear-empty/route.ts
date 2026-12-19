import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { isDemoModeEnabled } from "@/lib/demo-mode";

export async function POST() {
  if (!isDemoModeEnabled()) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const auth = await requireApiAuth(Role.ADMIN);
  if (auth.response) return auth.response;

  try {
    await prisma.$transaction(async (tx) => {
      await tx.directMessage.deleteMany();
      await tx.messageThread.deleteMany();
      await tx.emailOutbox.deleteMany();
      await tx.notification.deleteMany();
      await tx.auditLog.deleteMany();
      await tx.deposit.deleteMany();
      await tx.loanReservation.deleteMany();
      await tx.appeal.deleteMany();
      await tx.bookCopy.deleteMany();
      await tx.user.deleteMany({
        where: { role: { not: Role.ADMIN } },
      });
    });

    const adminsRemaining = await prisma.user.count({
      where: { role: Role.ADMIN },
    });

    return NextResponse.json({
      ok: true,
      summary: {
        adminsRemaining,
        bookCopies: 0,
        loans: 0,
        deposits: 0,
      },
      message: "Database cleared to empty clean-slate state.",
    });
  } catch (error) {
    console.error("Demo clear-empty error:", error);
    return NextResponse.json(
      { error: "Unable to clear database to empty state." },
      { status: 500 }
    );
  }
}
