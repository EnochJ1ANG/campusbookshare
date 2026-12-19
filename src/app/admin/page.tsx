import Link from "next/link";
import {
  BookOpen,
  Clock,
  Library,
  ShieldAlert,
  Timer,
  Wallet,
} from "lucide-react";
import { requirePageAuth } from "@/lib/auth";
import { getDashboardAnalytics } from "@/lib/analytics";
import { prisma } from "@/lib/prisma";
import { StatusBadge } from "@/components/StatusBadge";
import { AdminDashboardTabs } from "@/components/AdminDashboardTabs";
import { AdminSubNav } from "@/components/AdminSubNav";
import { SdgImpactPanel } from "@/components/SdgImpactPanel";
import { ExportCsvLinks } from "@/components/ExportCsvLinks";
import { T, TAction, TDate } from "@/lib/i18n";
import { daysBetween, formatRM } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  await requirePageAuth("ADMIN", "/admin");
  const params = await searchParams;

  const [analytics, overdueLoans, recentLogs, emailLogs] = await Promise.all([
    getDashboardAnalytics(),
    prisma.loanReservation.findMany({
      where: { status: { in: ["OVERDUE", "ESCALATED"] } },
      include: {
        bookCopy: { select: { copyId: true, title: true } },
        borrower: { select: { name: true, matricNo: true } },
      },
      orderBy: { dueDate: "asc" },
      take: 5,
    }),
    prisma.auditLog.findMany({
      include: { actor: { select: { name: true, role: true } } },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    prisma.emailOutbox.findMany({
      include: { user: { select: { name: true, matricNo: true } } },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);

  const mappedEmails = emailLogs.map((e) => ({
    id: e.id,
    toEmail: e.toEmail,
    type: e.type,
    subject: e.subject,
    bodyText: e.bodyText,
    deliveryMode: e.deliveryMode,
    status: e.status,
    createdAt: e.createdAt.toISOString(),
    user: e.user,
  }));

  return (
    <div className="space-y-6">
      {params.notice === "student_only" && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800">
          <T k="adm.studentOnlyNotice" />
        </div>
      )}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            <T k="adm.overviewTitle" />
          </h2>
          <p className="text-sm text-slate-600">
            <T k="adm.overviewSub" />
          </p>
        </div>

        <ExportCsvLinks />
      </div>

      <AdminSubNav />

      <AdminDashboardTabs
        emails={mappedEmails}
        overviewContent={
          <div className="space-y-6">
            {/* 6 Live KPI Cards */}
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wide">
              <T k="adm.kpiActiveCopies" />
            </span>
            <Library className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
            {analytics.totalActiveCopies}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            <T
              k="adm.kpiActiveCopiesSub"
              vars={{
                avail: analytics.availableCopies,
                total: analytics.totalCopies,
              }}
            />
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wide">
              <T k="adm.kpiOnLoan" />
            </span>
            <BookOpen className="h-4 w-4 text-teal-600" />
          </div>
          <p className="mt-2 text-3xl font-bold tabular-nums text-teal-800">
            {analytics.currentlyOnLoan}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            <T k="myLoans.noRenewals" />
          </p>
        </div>

        <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-4 shadow-xs">
          <div className="flex items-center justify-between text-rose-700">
            <span className="text-xs font-semibold uppercase tracking-wide">
              <T k="adm.kpiOverdue" />
            </span>
            <ShieldAlert className="h-4 w-4" />
          </div>
          <p className="mt-2 text-3xl font-bold tabular-nums text-rose-800">
            {analytics.overdueAndEscalatedCount}
          </p>
          <p className="mt-1 text-xs text-rose-700/80">
            <T k="adm.kpiOverdueSub" vars={{ n: analytics.openAppealsCount }} />
          </p>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 shadow-xs">
          <div className="flex items-center justify-between text-amber-700">
            <span className="text-xs font-semibold uppercase tracking-wide">
              <T k="adm.kpiPending" />
            </span>
            <Clock className="h-4 w-4" />
          </div>
          <p className="mt-2 text-3xl font-bold tabular-nums text-amber-800">
            {analytics.pendingInspections}
          </p>
          <Link href="/admin/inventory" className="mt-1 inline-block text-xs font-semibold text-amber-800 underline">
            <T k="adm.openIntakeLink" />
          </Link>
        </div>

        <div className="rounded-xl border border-orange-200 bg-orange-50/40 p-4 shadow-xs">
          <div className="flex items-center justify-between text-orange-700">
            <span className="text-xs font-semibold uppercase tracking-wide">
              <T k="adm.kpiIdle" />
            </span>
            <Timer className="h-4 w-4" />
          </div>
          <p className="mt-2 text-3xl font-bold tabular-nums text-orange-800">
            {analytics.idleCopies90d}
          </p>
          <Link href="/admin/idle-stock" className="mt-1 inline-block text-xs font-semibold text-orange-800 underline">
            <T k="adm.openIdleLink" />
          </Link>
        </div>

        <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-4 shadow-xs">
          <div className="flex items-center justify-between text-teal-700">
            <span className="text-xs font-semibold uppercase tracking-wide">
              <T k="adm.kpiDeposits" />
            </span>
            <Wallet className="h-4 w-4" />
          </div>
          <p className="mt-2 text-3xl font-bold tabular-nums text-teal-900">
            {formatRM(analytics.activeSimulatedDepositsSen)}
          </p>
          <p className="mt-1 text-xs text-teal-800/80">
            <T
              k="adm.kpiDepositsSub"
              vars={{
                n: analytics.pendingRefundsCount,
                amt: formatRM(analytics.pendingRefundsSen),
              }}
            />
          </p>
        </div>
      </section>

      {/* UN SDG 12 Impact Panel with Charts */}
      <SdgImpactPanel analytics={analytics} />

      {/* Overdue Snapshot + Latest Audit Trail */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900">
              <T k="adm.overdueSnapshot" />
            </h3>
            <Link
              href="/admin/circulation"
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              <T k="adm.openCircLink" />
            </Link>
          </div>
          {overdueLoans.length === 0 ? (
            <p className="text-xs text-slate-500">
              <T k="circ.noOverdue" />
            </p>
          ) : (
            <div className="space-y-2.5">
              {overdueLoans.map((l) => (
                <div
                  key={l.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50/40 p-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-mono font-bold text-rose-700">
                      {l.bookCopy.copyId}
                    </p>
                    <p className="truncate font-medium text-slate-900">
                      {l.bookCopy.title}
                    </p>
                    <p className="text-slate-600">
                      {l.borrower.name} ({l.borrower.matricNo})
                    </p>
                  </div>
                  <div className="shrink-0 text-right space-y-1">
                    <StatusBadge status={l.status} />
                    {l.dueDate && (
                      <p className="font-semibold text-rose-700">
                        <T k="common.daysLate" vars={{ n: daysBetween(l.dueDate) }} />
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900">
              <T k="adm.latestAudit" />
            </h3>
            <Link
              href="/admin/audit"
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              <T k="adm.fullAuditLink" />
            </Link>
          </div>
          <div className="space-y-2">
            {recentLogs.map((log) => (
              <div
                key={log.id}
                className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-emerald-700">
                    <TAction value={log.actionType} />
                  </span>
                  <span className="text-[10px] text-slate-400">
                    <TDate value={log.createdAt} withTime />
                  </span>
                </div>
                <p className="mt-0.5 text-slate-700">{log.summary}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
          </div>
        }
      />
    </div>
  );
}
