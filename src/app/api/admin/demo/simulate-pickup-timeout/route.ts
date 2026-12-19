import { NextResponse } from "next/server";
import { LoanStatus, Role } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { requireApiAuth } from "@/lib/auth";
import { isDemoModeEnabled } from "@/lib/demo-mode";
import { formatDate, subtractOperatingDays } from "@/lib/format";

const schema = z.object({
  loanId: z.string().trim().min(1, "Please select a RESERVED loan."),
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
        { error: parsed.error.issues[0]?.message ?? "Invalid loanId." },
        { status: 400 }
      );
    }

    const existing = await prisma.loanReservation.findUnique({
      where: { id: parsed.data.loanId },
      include: {
        bookCopy: { select: { copyId: true, title: true } },
        borrower: { select: { name: true, matricNo: true } },
      },
    });
    if (!existing) {
      return NextResponse.json({ error: "Reservation not found." }, { status: 404 });
    }
    if (existing.status !== LoanStatus.RESERVED) {
      return NextResponse.json(
        {
          error: `Only RESERVED loans can simulate pickup timeout (current: ${existing.status}).`,
        },
        { status: 400 }
      );
    }

    const newDeadline = subtractOperatingDays(new Date(), 3);
    const updated = await prisma.loanReservation.update({
      where: { id: existing.id },
      data: { pickupDeadline: newDeadline },
    });

    await auditLog({
      actorId: auth.user.id,
      actionType: "DEMO_SIMULATE_PICKUP_TIMEOUT",
      entityType: "LoanReservation",
      entityId: updated.id,
      summary: `[DEMO] Shifted pickupDeadline for ${existing.bookCopy.copyId} (${existing.borrower.matricNo}) back 3 operating days to ${formatDate(newDeadline)}.`,
    });

    return NextResponse.json({
      loan: updated,
      message: `Simulated +3 operating days pickup timeout on ${existing.bookCopy.copyId}. Run Expiry Check on /admin/circulation next.`,
    });
  } catch (error) {
    console.error("Simulate pickup timeout error:", error);
    return NextResponse.json(
      { error: "Unable to simulate pickup timeout." },
      { status: 500 }
    );
  }
}
