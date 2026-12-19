import { requirePageAuth } from "@/lib/auth";
import { checkBorrowingEligibility } from "@/lib/eligibility";
import { prisma } from "@/lib/prisma";
import { AdminSubNav } from "@/components/AdminSubNav";
import { T } from "@/lib/i18n";
import { AdminUsersClient } from "@/components/AdminUsersClient";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  await requirePageAuth("ADMIN", "/admin/users");

  const [appeals, studentsRaw] = await Promise.all([
    prisma.appeal.findMany({
      include: {
        user: { select: { id: true, name: true, matricNo: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.user.findMany({
      where: { role: "STUDENT" },
      orderBy: { matricNo: "asc" },
    }),
  ]);

  const students = await Promise.all(
    studentsRaw.map(async (s) => {
      const eligibility = await checkBorrowingEligibility(s.id);
      return {
        id: s.id,
        name: s.name,
        matricNo: s.matricNo,
        email: s.email,
        isCampusVerified: s.isCampusVerified,
        creditScore: s.creditScore,
        noShowCount60d: s.noShowCount60d,
        restrictedUntil: s.restrictedUntil ? s.restrictedUntil.toISOString() : null,
        isRestrictedList: s.isRestrictedList,
        restrictionReason: s.restrictionReason,
        occupiedSlots: eligibility?.occupiedSlots ?? 0,
        overdueCount: eligibility?.overdueCount ?? 0,
        eligible: eligibility?.eligible ?? false,
      };
    })
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          <T k="users.title" />
        </h2>
        <p className="text-sm text-slate-600">
          <T k="users.subtitle" />
        </p>
      </div>

      <AdminSubNav />

      <AdminUsersClient
        appeals={appeals.map((a) => ({
          id: a.id,
          reason: a.reason,
          status: a.status,
          adminNotes: a.adminNotes,
          createdAt: a.createdAt.toISOString(),
          reviewedAt: a.reviewedAt ? a.reviewedAt.toISOString() : null,
          user: a.user,
        }))}
        students={students}
      />
    </div>
  );
}
