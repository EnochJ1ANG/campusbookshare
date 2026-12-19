import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAuth, setSessionCookie } from "@/lib/auth";
import { isDemoModeEnabled } from "@/lib/demo-mode";
import { resetAndSeedDatabase } from "@/lib/seed-data";

export async function POST() {
  if (!isDemoModeEnabled()) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  const auth = await requireApiAuth(Role.ADMIN);
  if (auth.response) return auth.response;

  try {
    const { summary } = await resetAndSeedDatabase(prisma);

    // Re-issue cookie for the freshly recreated Admin user so the session stays valid
    const freshAdmin = await prisma.user.findUnique({
      where: { email: "admin@usm.my" },
      select: { id: true, role: true, email: true, name: true, matricNo: true },
    });

    if (freshAdmin) {
      await setSessionCookie(freshAdmin);
    }

    return NextResponse.json({
      ok: true,
      summary,
      message: "Database reset to clean seeded state.",
    });
  } catch (error) {
    console.error("Demo reset error:", error);
    return NextResponse.json(
      { error: "Unable to reset database to clean seed state." },
      { status: 500 }
    );
  }
}
