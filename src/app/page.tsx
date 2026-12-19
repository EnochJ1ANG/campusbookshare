import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BookOpenCheck,
  Clock,
  Leaf,
  Library,
  Scale,
  ShieldAlert,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getDashboardAnalytics } from "@/lib/analytics";
import { BookCoverImage } from "@/components/BookCoverImage";
import { AiRecommendationsSection } from "@/components/AiRecommendationsSection";
import { SdgImpactPanel } from "@/components/SdgImpactPanel";
import { StatusBadge } from "@/components/StatusBadge";
import { QuickSearchBar } from "@/components/QuickSearchBar";
import { T, TAction, TCategory, TDate, TEntity } from "@/lib/i18n";
import { daysBetween, formatRM } from "@/lib/format";
import { IDLE_STOCK_DAYS } from "@/lib/constraints";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [currentUser, books, activeDeposits, recentLogs, openAppeals, unreadNotifications, analytics] =
    await Promise.all([
      getCurrentUser(),
      prisma.bookCopy.findMany({
        include: {
          owner: { select: { name: true, matricNo: true } },
          loans: {
            orderBy: { reservedAt: "desc" },
            take: 1,
            include: {
              borrower: { select: { name: true, matricNo: true } },
              deposit: true,
            },
          },
        },
        orderBy: { copyId: "asc" },
      }),
      prisma.deposit.findMany({
        include: {
          borrower: { select: { name: true, matricNo: true } },
          loan: {
            include: {
              bookCopy: { select: { copyId: true, title: true } },
            },
          },
        },
        orderBy: { updatedAt: "desc" },
      }),
      prisma.auditLog.findMany({
        include: { actor: { select: { name: true, role: true } } },
        orderBy: { createdAt: "desc" },
        take: 6,
      }),
      prisma.appeal.count({ where: { status: "PENDING" } }),
      prisma.notification.count({ where: { isRead: false } }),
      getDashboardAnalytics(),
    ]);

  const totalCopies = books.length;
  const availableCopies = books.filter((b) => b.status === "AVAILABLE");
  const pendingInspections = books.filter((b) => b.status === "PENDING_INSPECTION");
  const overdueCopies = books.filter((b) => b.status === "OVERDUE");
  const underReviewCopies = books.filter((b) => b.status === "UNDER_REVIEW");
  const idleCandidates = availableCopies.filter(
    (b) => b.lastLoanedAt && daysBetween(b.lastLoanedAt) >= IDLE_STOCK_DAYS
  );

  const overdueDays = overdueCopies[0]?.loans[0]?.dueDate
    ? daysBetween(overdueCopies[0].loans[0].dueDate)
    : 0;

  return (
    <div className="space-y-6">
      {/* Hero / SDG Banner */}
      <section className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-700 p-6 text-white shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-emerald-50 backdrop-blur">
              <Leaf className="h-3.5 w-3.5" />
              <T k="home.heroBadge" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              <T k="home.heroTitle" />
            </h2>
            <p className="text-sm leading-relaxed text-emerald-50/90">
              <T k="home.heroDesc" />
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/catalogue"
              className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-emerald-800 shadow-sm transition hover:bg-emerald-50"
            >
              <T k="home.browseBtn" />
              <ArrowRight className="h-4 w-4" />
            </Link>
            {!currentUser ? (
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-lg border border-white/30 bg-white/10 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                <T k="home.signInBtn" />
              </Link>
            ) : currentUser.role === "ADMIN" ? (
              <Link
                href="/admin"
                className="inline-flex items-center gap-2 rounded-lg border border-white/30 bg-white/10 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                <T k="home.adminDashBtn" />
              </Link>
            ) : (
              <Link
                href="/submit-book"
                className="inline-flex items-center gap-2 rounded-lg border border-white/30 bg-white/10 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                <T k="home.submitBookBtn" />
              </Link>
            )}
          </div>
        </div>

        <QuickSearchBar />
      </section>

      {/* Dual-Mode AI Personalized Recommendations */}
      <AiRecommendationsSection
        isLoggedInStudent={currentUser?.role === "STUDENT"}
        isGuest={!currentUser}
      />

      {/* KPI Stat Cards */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              <T k="home.kpiTotal" />
            </p>
            <Library className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">{totalCopies}</p>
          <p className="mt-1 text-xs text-slate-500">
            <T k="home.kpiTotalSub" />
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              <T k="home.kpiAvailable" />
            </p>
            <BookOpenCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-bold text-emerald-700">
            {availableCopies.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            <T k="home.kpiAvailableSub" vars={{ n: idleCandidates.length }} />
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              <T k="home.kpiPending" />
            </p>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-3xl font-bold text-amber-700">
            {pendingInspections.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            <T k="home.kpiPendingSub" />
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              <T k="home.kpiOverdue" />
            </p>
            <ShieldAlert className="h-4 w-4 text-rose-600" />
          </div>
          <p className="mt-2 text-3xl font-bold text-rose-700">
            {overdueCopies.length + underReviewCopies.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            <T
              k="home.kpiOverdueSub"
              vars={{ a: openAppeals, n: unreadNotifications }}
            />
          </p>
        </div>
      </section>

      {/* Compact UN SDG 12 Impact Summary */}
      <SdgImpactPanel analytics={analytics} compact />

      {/* Actionable Alerts Strip */}
      <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <Link
          href="/loans"
          className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50/70 p-4 transition hover:bg-rose-50"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <div className="text-xs">
            <p className="font-semibold text-rose-900">
              <T k="home.alertOverdueTitle" />
            </p>
            <p className="mt-0.5 text-rose-800/90">
              {overdueCopies[0] ? (
                <T
                  k="home.alertOverdueDesc"
                  vars={{ id: overdueCopies[0].copyId, d: overdueDays }}
                />
              ) : (
                <T k="home.alertOverdueNone" />
              )}
            </p>
          </div>
        </Link>

        <Link
          href="/admin"
          className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 transition hover:bg-amber-50"
        >
          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div className="text-xs">
            <p className="font-semibold text-amber-900">
              <T k="home.alertIdleTitle" />
            </p>
            <p className="mt-0.5 text-amber-800/90">
              {idleCandidates[0] && idleCandidates[0].lastLoanedAt ? (
                <T
                  k="home.alertIdleDesc"
                  vars={{
                    id: idleCandidates[0].copyId,
                    d: daysBetween(idleCandidates[0].lastLoanedAt),
                  }}
                />
              ) : (
                <T k="home.alertIdleNone" />
              )}
            </p>
          </div>
        </Link>

        <Link
          href="/admin"
          className="flex items-start gap-3 rounded-xl border border-sky-200 bg-sky-50/70 p-4 transition hover:bg-sky-50"
        >
          <Library className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
          <div className="text-xs">
            <p className="font-semibold text-sky-900">
              <T k="home.alertInspectTitle" />
            </p>
            <p className="mt-0.5 text-sky-800/90">
              <T
                k="home.alertInspectDesc"
                vars={{ n: pendingInspections.length }}
              />
            </p>
          </div>
        </Link>

        <Link
          href="/admin"
          className="flex items-start gap-3 rounded-xl border border-orange-200 bg-orange-50/70 p-4 transition hover:bg-orange-50"
        >
          <Scale className="mt-0.5 h-4 w-4 shrink-0 text-orange-600" />
          <div className="text-xs">
            <p className="font-semibold text-orange-900">
              <T k="home.alertDisputeTitle" />
            </p>
            <p className="mt-0.5 text-orange-800/90">
              {underReviewCopies[0] ? (
                <T
                  k="home.alertDisputeDesc"
                  vars={{ id: underReviewCopies[0].copyId }}
                />
              ) : (
                <T k="home.alertDisputeNone" />
              )}
            </p>
          </div>
        </Link>
      </section>

      {/* Catalog Preview Table */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              <T k="home.catalogTitle" /> ({totalCopies})
            </h3>
            <p className="text-xs text-slate-500">
              <T k="home.catalogSub" />
            </p>
          </div>
          <Link
            href="/catalogue"
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
          >
            <T k="home.searchCatLink" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="whitespace-nowrap px-3 py-2.5"><T k="home.colCopyBook" /></th>
                <th className="whitespace-nowrap px-3 py-2.5"><T k="common.category" /></th>
                <th className="whitespace-nowrap px-3 py-2.5"><T k="cat.shelfLocation" /></th>
                <th className="whitespace-nowrap px-3 py-2.5"><T k="common.dimensionsShort" /></th>
                <th className="whitespace-nowrap px-3 py-2.5 text-right"><T k="common.deposit" /></th>
                <th className="whitespace-nowrap px-3 py-2.5"><T k="common.status" /></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {books.map((book) => (
                <tr key={book.id} className="transition hover:bg-slate-50/70">
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-3">
                      <BookCoverImage
                        src={book.conditionPhotoUrl}
                        alt={book.title}
                        className="h-12 w-9 shrink-0 rounded border border-slate-200 object-cover"
                      />
                      <div className="min-w-0 max-w-[250px]">
                        <Link
                          href={`/catalogue/${book.id}`}
                          className="font-mono text-[11px] font-semibold text-emerald-700 hover:underline"
                        >
                          {book.copyId}
                        </Link>
                        <Link
                          href={`/catalogue/${book.id}`}
                          className="block truncate font-medium text-slate-900 hover:text-emerald-800"
                        >
                          {book.title}
                        </Link>
                        <p className="truncate text-xs text-slate-500">
                          {book.author}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-xs text-slate-700">
                    <TCategory value={book.category} />
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-xs text-slate-600">
                    {book.shelfLocation ?? (
                      <span className="italic text-slate-400">
                        <T k="common.unassigned" />
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs text-slate-600">
                    {book.lengthCm} × {book.widthCm} × {book.thicknessCm}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-right font-semibold tabular-nums text-slate-900">
                    {formatRM(book.approvedValueSen)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5">
                    <StatusBadge status={book.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bottom Split: Simulated Deposits + Recent Audit Log */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                <T k="home.simulatedDeposits" />
              </h3>
              <p className="text-xs text-slate-500">
                <T k="home.simulatedDepositsSub" />
              </p>
            </div>
            <Link
              href="/loans"
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
            >
              <T k="home.allLoansLink" />
            </Link>
          </div>
          <div className="mt-4 divide-y divide-slate-100">
            {activeDeposits.map((dep) => (
              <div
                key={dep.id}
                className="flex items-center justify-between gap-3 py-3 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-mono text-xs font-semibold text-slate-800">
                    {dep.referenceId}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {dep.loan.bookCopy.copyId} · {dep.borrower.name}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="font-semibold tabular-nums text-slate-900">
                    {formatRM(dep.amountSen)}
                  </span>
                  <StatusBadge status={dep.status} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                <T k="home.recentAudit" />
              </h3>
              <p className="text-xs text-slate-500">
                <T k="home.recentAuditSub" />
              </p>
            </div>
            <Link
              href="/admin"
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
            >
              <T k="home.fullLogLink" />
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {recentLogs.map((log) => (
              <div
                key={log.id}
                className="rounded-lg border border-slate-100 bg-slate-50/70 p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-emerald-700">
                    <TAction value={log.actionType} />
                  </span>
                  <span className="text-[11px] text-slate-400">
                    <TDate value={log.createdAt} withTime />
                  </span>
                </div>
                <p className="mt-1 text-slate-700">{log.summary}</p>
                <p className="mt-1 text-[11px] text-slate-500">
                  <T k="common.actor" />: {log.actor?.name ?? "System"} (
                  <TEntity value={log.entityType} />)
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
