import { NextResponse } from "next/server";
import { CopyStatus, OwnerConsentAction, Role } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { requireApiAuth } from "@/lib/auth";
import { isDemoModeEnabled } from "@/lib/demo-mode";
import { addCalendarDays, formatDate } from "@/lib/format";

const schema = z.object({
  bookCopyId: z.string().trim().min(1, "Please select an AVAILABLE book."),
});

export async function POST(request: Request) {
  if (!isDemoModeEnabled()) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  const auth = await requireApiAuth(Role.ADMIN);
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid bookCopyId." },
        { status: 400 }
      );
    }

    const existing = await prisma.bookCopy.findUnique({
      where: { id: parsed.data.bookCopyId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Book copy not found." }, { status: 404 });
    }
    if (existing.status !== CopyStatus.AVAILABLE) {
      return NextResponse.json(
        { error: `Only AVAILABLE copies can simulate 90-day idle status (current: ${existing.status}).` },
        { status: 400 }
      );
    }

    const simulatedLastLoaned = addCalendarDays(new Date(), -95);
    const updated = await prisma.bookCopy.update({
      where: { id: existing.id },
      data: {
        lastLoanedAt: simulatedLastLoaned,
        idleFlaggedAt: null,
        idleNoticeDeadline: null,
        ownerConsentAction: OwnerConsentAction.NONE,
        ownerConsentAt: null,
      },
    });

    await auditLog({
      actorId: auth.user.id,
      actionType: "DEMO_SIMULATE_IDLE_90D",
      entityType: "BookCopy",
      entityId: updated.id,
      summary: `[DEMO] Simulated 95-day idle state for ${updated.copyId} (lastLoanedAt set to ${formatDate(simulatedLastLoaned)}).`,
    });

    return NextResponse.json({
      book: updated,
      message: `Simulated 95-day idle state on ${updated.copyId}. Open /admin/idle-stock to flag & send the 14-day owner notice.`,
    });
  } catch (error) {
    console.error("Simulate idle error:", error);
    return NextResponse.json(
      { error: "Unable to simulate 90-day idle book." },
      { status: 500 }
    );
  }
}
