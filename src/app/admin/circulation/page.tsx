import { requirePageAuth } from "@/lib/auth";
import { syncOverdueLoans } from "@/lib/circulation";
import { prisma } from "@/lib/prisma";
import { daysBetween } from "@/lib/format";
import { AdminSubNav } from "@/components/AdminSubNav";
import { T } from "@/lib/i18n";
import {
  AdminCirculationClient,
  type CirculationLoanRow,
} from "@/components/AdminCirculationClient";

export const dynamic = "force-dynamic";

export default async function AdminCirculationPage() {
  const admin = await requirePageAuth("ADMIN", "/admin/circulation");

  // Automatically transition past-due ON_LOAN items to OVERDUE
  await syncOverdueLoans(admin.id);

  const [loansRaw, flaggedUsersRaw] = await Promise.all([
    prisma.loanReservation.findMany({
      where: {
        status: { in: ["RESERVED", "ON_LOAN", "OVERDUE", "ESCALATED"] },
      },
      include: {
        bookCopy: {
          select: {
            id: true,
            copyId: true,
            title: true,
            shelfLocation: true,
            conditionNotes: true,
            conditionPhotoUrl: true,
            approvedValueSen: true,
          },
        },
        borrower: {
          select: {
            id: true,
            name: true,
            matricNo: true,
            email: true,
            isCampusVerified: true,
            noShowCount60d: true,
            isRestrictedList: true,
          },
        },
        deposit: {
          select: {
            referenceId: true,
            amountSen: true,
            status: true,
          },
        },
      },
      orderBy: { reservedAt: "asc" },
    }),
    prisma.user.findMany({
      where: { role: "STUDENT", noShowCount60d: { gte: 2 } },
      select: {
        id: true,
        name: true,
        matricNo: true,
        noShowCount60d: true,
        restrictedUntil: true,
        isRestrictedList: true,
      },
      orderBy: { noShowCount60d: "desc" },
    }),
  ]);

  const now = Date.now();
  const mapRow = (l: (typeof loansRaw)[number]): CirculationLoanRow => ({
    id: l.id,
    status: l.status,
    reservedAt: l.reservedAt.toISOString(),
    pickupDeadline: l.pickupDeadline.toISOString(),
    collectedAt: l.collectedAt ? l.collectedAt.toISOString() : null,
    dueDate: l.dueDate ? l.dueDate.toISOString() : null,
    overdueDays:
      l.dueDate && (l.status === "OVERDUE" || l.status === "ESCALATED")
        ? Math.max(0, daysBetween(l.dueDate))
        : 0,
    isPastPickup: l.status === "RESERVED" && l.pickupDeadline.getTime() < now,
    bookCopy: l.bookCopy,
    borrower: l.borrower,
    deposit: l.deposit,
  });

  const rows = loansRaw.map(mapRow);
  const reservations = rows.filter((r) => r.status === "RESERVED");
  const activeLoans = rows.filter(
    (r) => r.status === "ON_LOAN" || r.status === "OVERDUE" || r.status === "ESCALATED"
  );
  const overdueLoans = rows
    .filter((r) => r.status === "OVERDUE" || r.status === "ESCALATED")
    .sort((a, b) => b.overdueDays - a.overdueDays);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          <T k="circ.title" />
        </h2>
        <p className="text-sm text-slate-600">
          <T k="circ.subtitle" />
        </p>
      </div>

      <AdminSubNav />

      <AdminCirculationClient
        reservations={reservations}
        activeLoans={activeLoans}
        overdueLoans={overdueLoans}
        flaggedStudents={flaggedUsersRaw.map((u) => ({
          id: u.id,
          name: u.name,
          matricNo: u.matricNo,
          noShowCount60d: u.noShowCount60d,
          restrictedUntil: u.restrictedUntil ? u.restrictedUntil.toISOString() : null,
          isRestrictedList: u.isRestrictedList,
        }))}
      />
    </div>
  );
}
