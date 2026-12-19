import { requirePageAuth } from "@/lib/auth";
import { checkBorrowingEligibility } from "@/lib/eligibility";
import { prisma } from "@/lib/prisma";
import { daysBetween } from "@/lib/format";
import { MyLoansClient } from "@/components/MyLoansClient";
import { T } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function MyLoansPage() {
  const user = await requirePageAuth("STUDENT", "/my-loans");

  const [eligibility, loans] = await Promise.all([
    checkBorrowingEligibility(user.id),
    prisma.loanReservation.findMany({
      where: { borrowerId: user.id },
      include: {
        bookCopy: {
          select: {
            id: true,
            copyId: true,
            title: true,
            author: true,
            shelfLocation: true,
            conditionPhotoUrl: true,
          },
        },
        deposit: {
          select: {
            referenceId: true,
            baseValueSen: true,
            discountPercent: true,
            amountSen: true,
            status: true,
            notes: true,
          },
        },
      },
      orderBy: { reservedAt: "desc" },
    }),
  ]);

  const now = Date.now();
  const rows = loans.map((l) => {
    const overdueDays =
      l.dueDate &&
      (l.status === "OVERDUE" || l.status === "ESCALATED" || l.status === "ON_LOAN")
        ? Math.max(0, daysBetween(l.dueDate))
        : 0;
    const hoursUntilPickup = (l.pickupDeadline.getTime() - now) / (1000 * 60 * 60);
    return {
      id: l.id,
      status: l.status,
      reservedAt: l.reservedAt.toISOString(),
      pickupDeadline: l.pickupDeadline.toISOString(),
      collectedAt: l.collectedAt ? l.collectedAt.toISOString() : null,
      dueDate: l.dueDate ? l.dueDate.toISOString() : null,
      returnedAt: l.returnedAt ? l.returnedAt.toISOString() : null,
      returnConditionNotes: l.returnConditionNotes,
      hasDamageDispute: l.hasDamageDispute,
      isUnexcusedNoShow: l.isUnexcusedNoShow,
      overdueDays,
      hoursUntilPickup,
      bookCopy: l.bookCopy,
      deposit: l.deposit,
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          <T k="myLoans.title" />
        </h2>
        <p className="text-sm text-slate-600">
          <T k="myLoans.subtitle" />
        </p>
      </div>

      <MyLoansClient
        loans={rows}
        occupiedSlots={eligibility?.occupiedSlots ?? 0}
        maxSlots={eligibility?.maxSlots ?? 2}
        creditScore={eligibility?.creditScore ?? user.creditScore}
      />
    </div>
  );
}
