import { prisma } from "@/lib/prisma";
import { CreditTierBadge } from "@/components/CreditTierBadge";
import { StatusBadge } from "@/components/StatusBadge";
import { T, TDate } from "@/lib/i18n";
import { daysBetween, formatRM } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function LoansPage() {
  const loans = await prisma.loanReservation.findMany({
    include: {
      bookCopy: {
        select: {
          copyId: true,
          title: true,
          shelfLocation: true,
          approvedValueSen: true,
        },
      },
      borrower: {
        select: { name: true, matricNo: true, email: true, creditScore: true },
      },
      deposit: true,
    },
    orderBy: { reservedAt: "desc" },
  });

  const totalHeldSen = loans.reduce((sum, loan) => {
    if (
      loan.deposit &&
      (loan.deposit.status === "CONFIRMED" ||
        loan.deposit.status === "REFUND_PENDING")
    ) {
      return sum + loan.deposit.amountSen;
    }
    return sum;
  }, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            <T k="loans.title" />
          </h2>
          <p className="text-sm text-slate-600">
            <T k="loans.subtitle" />
          </p>
        </div>
        <div className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-right">
          <p className="text-[11px] font-medium uppercase tracking-wide text-teal-700">
            <T k="loans.heldTotal" />
          </p>
          <p className="text-xl font-bold tabular-nums text-teal-900">
            {formatRM(totalHeldSen)}
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3"><T k="common.bookCopy" /></th>
                <th className="px-4 py-3"><T k="common.borrower" /></th>
                <th className="px-4 py-3"><T k="common.loanStatus" /></th>
                <th className="px-4 py-3"><T k="common.pickupDeadline" /></th>
                <th className="px-4 py-3"><T k="common.dueReturned" /></th>
                <th className="px-4 py-3"><T k="common.simulatedDeposit" /></th>
                <th className="px-5 py-3"><T k="common.depositStatus" /></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loans.map((loan) => {
                const overdueDays =
                  loan.status === "OVERDUE" && loan.dueDate
                    ? daysBetween(loan.dueDate)
                    : 0;

                return (
                  <tr key={loan.id} className="align-top hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-mono text-xs font-semibold text-emerald-700">
                        {loan.bookCopy.copyId}
                      </p>
                      <p className="font-medium text-slate-900">
                        {loan.bookCopy.title}
                      </p>
                      {loan.returnConditionNotes && (
                        <p className="mt-1 text-xs text-slate-500">
                          <T k="loans.returnNote" />: {loan.returnConditionNotes}
                        </p>
                      )}
                      {loan.hasDamageDispute && (
                        <span className="mt-1 inline-flex rounded bg-orange-100 px-2 py-0.5 text-[10px] font-semibold text-orange-800">
                          <T k="loans.damageFlag" />
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs space-y-1">
                      <p className="font-medium text-slate-800">
                        {loan.borrower.name}
                      </p>
                      <p className="text-slate-500">
                        <T k="common.matric" />: {loan.borrower.matricNo}
                      </p>
                      <CreditTierBadge score={loan.borrower.creditScore} />
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={loan.status} />
                      {overdueDays > 0 && (
                        <p className="mt-1 text-xs font-semibold text-rose-700">
                          <T k="common.daysOverdue" vars={{ n: overdueDays }} />
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-700">
                      <TDate value={loan.pickupDeadline} />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-700">
                      <p>
                        <T k="common.due" />: <TDate value={loan.dueDate} />
                      </p>
                      {loan.returnedAt && (
                        <p className="mt-0.5 text-emerald-700">
                          <T k="common.returned" />: <TDate value={loan.returnedAt} />
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      {loan.deposit ? (
                        <div>
                          <p className="font-semibold tabular-nums text-slate-900">
                            {formatRM(loan.deposit.amountSen)}
                            {loan.deposit.discountPercent > 0 && (
                              <span className="ml-1 rounded bg-emerald-50 px-1 py-0.5 text-[10px] font-semibold text-emerald-700">
                                -{loan.deposit.discountPercent}%
                              </span>
                            )}
                          </p>
                          <p className="text-[10px] text-slate-500">
                            <T k="val.approvedShort" />: {formatRM(loan.deposit.baseValueSen)}
                          </p>
                          <p className="font-mono text-[11px] text-slate-500">
                            {loan.deposit.referenceId}
                          </p>
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      {loan.deposit ? (
                        <StatusBadge status={loan.deposit.status} />
                      ) : (
                        <span className="text-xs text-slate-400">
                          <T k="common.none" />
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
