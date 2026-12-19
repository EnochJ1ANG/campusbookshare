import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { formatRM } from "@/lib/format";

function escapeIcsText(value: string): string {
  return value
    .replaceAll("\\", "\\\\")
    .replaceAll("\r\n", "\\n")
    .replaceAll("\n", "\\n")
    .replaceAll(",", "\\,")
    .replaceAll(";", "\\;");
}

function formatIcsUtcStamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(
    date.getUTCDate()
  )}T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(
    date.getUTCSeconds()
  )}Z`;
}

/**
 * Computes 09:00–17:00 MYT (01:00–09:00 UTC) on the Malaysia calendar date of `dueDate`.
 */
function getMytBusinessWindowUtc(dueDate: Date): { start: Date; end: Date } {
  const MYT_OFFSET_MS = 8 * 60 * 60 * 1000;
  const myt = new Date(dueDate.getTime() + MYT_OFFSET_MS);
  const y = myt.getUTCFullYear();
  const m = myt.getUTCMonth();
  const d = myt.getUTCDate();
  return {
    start: new Date(Date.UTC(y, m, d, 1, 0, 0)), // 09:00 MYT
    end: new Date(Date.UTC(y, m, d, 9, 0, 0)), // 17:00 MYT
  };
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if (auth.response) return auth.response;

  const { id } = await context.params;
  const loan = await prisma.loanReservation.findUnique({
    where: { id },
    include: {
      bookCopy: {
        select: { copyId: true, title: true, shelfLocation: true },
      },
      deposit: {
        select: { referenceId: true, amountSen: true },
      },
    },
  });

  if (!loan) {
    return NextResponse.json({ error: "Loan not found." }, { status: 404 });
  }

  if (loan.borrowerId !== auth.user.id && auth.user.role !== Role.ADMIN) {
    return NextResponse.json(
      { error: "Access denied. You can only export calendar reminders for your own loans." },
      { status: 403 }
    );
  }

  if (!loan.dueDate) {
    return NextResponse.json(
      { error: "This reservation has no loan due date yet." },
      { status: 400 }
    );
  }

  const { start, end } = getMytBusinessWindowUtc(loan.dueDate);
  const nowStamp = formatIcsUtcStamp(new Date());
  const copyId = loan.bookCopy.copyId;
  const safeFileCopyId = copyId.replace(/[^A-Za-z0-9_-]/g, "");
  const summary = `Return Book: ${loan.bookCopy.title} (${copyId}) — CampusBookShare`;
  const descriptionLines = [
    `Copy ID: ${copyId}`,
    `Shelf / Return Location: ${loan.bookCopy.shelfLocation ?? "Campus Collection Point"}`,
    `Return Hours: Weekdays 9:00 AM – 5:00 PM MYT at Campus Collection Point`,
    loan.deposit
      ? `Simulated Deposit Ref: ${loan.deposit.referenceId} (${formatRM(loan.deposit.amountSen)})`
      : "Simulated Deposit Ref: N/A",
    `Important: No renewals are available in v1. Return on time to earn +10 credit score and avoid overdue penalties (-20 credit score).`,
  ];

  const icsLines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CampusBookShare//USM CAT304//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:loan-${loan.id}@campusbookshare.usm.my`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART:${formatIcsUtcStamp(start)}`,
    `DTEND:${formatIcsUtcStamp(end)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(descriptionLines.join("\n"))}`,
    `LOCATION:${escapeIcsText("CampusBookShare Collection Point, Universiti Sains Malaysia")}`,
    "STATUS:CONFIRMED",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeIcsText(`3-day reminder: Return ${loan.bookCopy.title} (${copyId})`)}`,
    "TRIGGER:-P3D",
    "END:VALARM",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeIcsText(`Due today morning: Return ${loan.bookCopy.title} (${copyId}) at Campus Collection Point`)}`,
    "TRIGGER:-PT1H",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ];

  return new NextResponse(icsLines.join("\r\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="campusbookshare-${safeFileCopyId}-due.ics"`,
      "Cache-Control": "no-store",
    },
  });
}
