import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const [
      users,
      bookCopies,
      loans,
      deposits,
      notifications,
      appeals,
      auditLogs,
      groupedStatuses,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.bookCopy.count(),
      prisma.loanReservation.count(),
      prisma.deposit.count(),
      prisma.notification.count(),
      prisma.appeal.count(),
      prisma.auditLog.count(),
      prisma.bookCopy.groupBy({
        by: ["status"],
        _count: { status: true },
      }),
    ]);

    const statuses = Object.fromEntries(
      groupedStatuses.map((row) => [row.status, row._count.status])
    );

    return NextResponse.json({
      ok: true,
      counts: {
        users,
        bookCopies,
        loans,
        deposits,
        notifications,
        appeals,
        auditLogs,
      },
      statuses,
    });
  } catch (error) {
    console.error("Health check failed:", error);
    return NextResponse.json(
      { ok: false, error: "Database health check failed" },
      { status: 500 }
    );
  }
}
