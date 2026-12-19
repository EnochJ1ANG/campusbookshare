import { notFound } from "next/navigation";
import { requirePageAuth } from "@/lib/auth";
import { isDemoModeEnabled } from "@/lib/demo-mode";
import { prisma } from "@/lib/prisma";
import { AdminSubNav } from "@/components/AdminSubNav";
import { AdminDemoToolsClient } from "@/components/AdminDemoToolsClient";
import { T } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function AdminDemoToolsPage() {
  if (!isDemoModeEnabled()) {
    notFound();
  }
  await requirePageAuth("ADMIN", "/admin/demo-tools");

  const [reservedLoans, onLoanRecords, availableBooks] = await Promise.all([
    prisma.loanReservation.findMany({
      where: { status: "RESERVED" },
      include: {
        bookCopy: { select: { copyId: true, title: true } },
        borrower: { select: { name: true, matricNo: true } },
      },
      orderBy: { reservedAt: "desc" },
    }),
    prisma.loanReservation.findMany({
      where: { status: "ON_LOAN" },
      include: {
        bookCopy: { select: { copyId: true, title: true } },
        borrower: { select: { name: true, matricNo: true } },
      },
      orderBy: { collectedAt: "desc" },
    }),
    prisma.bookCopy.findMany({
      where: { status: "AVAILABLE" },
      include: { owner: { select: { name: true, matricNo: true } } },
      orderBy: { copyId: "asc" },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          <T k="adm.demoTitle" />
        </h2>
        <p className="text-sm text-slate-600">
          <T k="adm.demoSub" />
        </p>
      </div>

      <AdminSubNav />

      <AdminDemoToolsClient
        reservedLoans={reservedLoans.map((l) => ({
          id: l.id,
          copyId: l.bookCopy.copyId,
          title: l.bookCopy.title,
          borrowerLabel: `${l.borrower.name} (${l.borrower.matricNo})`,
          pickupDeadline: l.pickupDeadline.toISOString(),
        }))}
        onLoanRecords={onLoanRecords.map((l) => ({
          id: l.id,
          copyId: l.bookCopy.copyId,
          title: l.bookCopy.title,
          borrowerLabel: `${l.borrower.name} (${l.borrower.matricNo})`,
          dueDate: l.dueDate ? l.dueDate.toISOString() : null,
        }))}
        availableBooks={availableBooks.map((b) => ({
          id: b.id,
          copyId: b.copyId,
          title: b.title,
          ownerLabel: `${b.owner.name} (${b.owner.matricNo})`,
          lastLoanedAt: b.lastLoanedAt ? b.lastLoanedAt.toISOString() : null,
        }))}
      />
    </div>
  );
}
