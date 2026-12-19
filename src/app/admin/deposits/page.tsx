import { requirePageAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminSubNav } from "@/components/AdminSubNav";
import { AdminDepositsClient } from "@/components/AdminDepositsClient";
import { T } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function AdminDepositsPage() {
  await requirePageAuth("ADMIN", "/admin/deposits");

  const deposits = await prisma.deposit.findMany({
    include: {
      borrower: { select: { name: true, matricNo: true, creditScore: true } },
      loan: {
        select: {
          id: true,
          status: true,
          hasDamageDispute: true,
          bookCopy: {
            select: {
              id: true,
              copyId: true,
              title: true,
              status: true,
            },
          },
        },
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          <T k="dep.title" />
        </h2>
        <p className="text-sm text-slate-600">
          <T k="dep.subtitle" />
        </p>
      </div>

      <AdminSubNav />

      <AdminDepositsClient
        deposits={deposits.map((d) => ({
          id: d.id,
          referenceId: d.referenceId,
          baseValueSen: d.baseValueSen,
          discountPercent: d.discountPercent,
          amountSen: d.amountSen,
          status: d.status,
          notes: d.notes,
          updatedAt: d.updatedAt.toISOString(),
          borrower: d.borrower,
          loan: d.loan,
        }))}
      />
    </div>
  );
}
