import { requirePageAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getIdleDays, isBookIdleCandidate } from "@/lib/constraints";
import { AdminSubNav } from "@/components/AdminSubNav";
import { T } from "@/lib/i18n";
import { AdminIdleStockClient } from "@/components/AdminIdleStockClient";

export const dynamic = "force-dynamic";

export default async function AdminIdleStockPage() {
  await requirePageAuth("ADMIN", "/admin/idle-stock");

  const [availableBooks, withdrawnBooks] = await Promise.all([
    prisma.bookCopy.findMany({
      where: { status: "AVAILABLE" },
      include: {
        owner: { select: { name: true, matricNo: true, email: true } },
      },
      orderBy: { lastLoanedAt: "asc" },
    }),
    prisma.bookCopy.findMany({
      where: {
        status: "WITHDRAWN",
        ownerConsentAction: { in: ["RETRIEVE", "DONATE"] },
      },
      include: {
        owner: { select: { name: true, matricNo: true, email: true } },
      },
      orderBy: { ownerConsentAt: "desc" },
    }),
  ]);

  const toRow = (b: (typeof availableBooks)[number]) => ({
    id: b.id,
    copyId: b.copyId,
    title: b.title,
    shelfLocation: b.shelfLocation,
    approvedValueSen: b.approvedValueSen,
    status: b.status,
    lastLoanedAt: b.lastLoanedAt ? b.lastLoanedAt.toISOString() : null,
    createdAt: b.createdAt.toISOString(),
    idleDays: getIdleDays(b),
    idleFlaggedAt: b.idleFlaggedAt ? b.idleFlaggedAt.toISOString() : null,
    idleNoticeDeadline: b.idleNoticeDeadline
      ? b.idleNoticeDeadline.toISOString()
      : null,
    ownerConsentAction: b.ownerConsentAction,
    ownerConsentAt: b.ownerConsentAt ? b.ownerConsentAt.toISOString() : null,
    owner: b.owner,
  });

  const candidates = availableBooks
    .filter((b) => isBookIdleCandidate(b) || b.idleFlaggedAt !== null)
    .map(toRow);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          <T k="idle.title" />
        </h2>
        <p className="text-sm text-slate-600">
          <T k="idle.subtitle" />
        </p>
      </div>

      <AdminSubNav />

      <AdminIdleStockClient
        candidates={candidates}
        withdrawnByConsent={withdrawnBooks.map(toRow)}
      />
    </div>
  );
}
