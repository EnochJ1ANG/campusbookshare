import Link from "next/link";
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  ShieldAlert,
  UserCircle,
} from "lucide-react";
import { requirePageAuth } from "@/lib/auth";
import { checkBorrowingEligibility } from "@/lib/eligibility";
import { CREDIT_SCORE_MAX } from "@/lib/credit";
import { prisma } from "@/lib/prisma";
import { AcademicProfileCard } from "@/components/AcademicProfileCard";
import { CampusOtpVerificationCard } from "@/components/CampusOtpVerificationCard";
import { CampusVerifiedBadge } from "@/components/CampusVerifiedBadge";
import { CreditTierBadge } from "@/components/CreditTierBadge";
import { parseFavoriteGenres } from "@/lib/profile-options";
import { StatusBadge } from "@/components/StatusBadge";
import { AppealForm } from "@/components/AppealForm";
import { T, TDate, TReason } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  const user = await requirePageAuth("STUDENT", "/account");
  const params = await searchParams;

  const [eligibility, appeals, notifications, otpState] = await Promise.all([
    checkBorrowingEligibility(user.id),
    prisma.appeal.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    }),
    prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
    !user.isCampusVerified
      ? prisma.user.findUnique({
          where: { id: user.id },
          select: { campusOtpCode: true, campusOtpExpiresAt: true },
        })
      : Promise.resolve(null),
  ]);

  const hasPendingAppeal = appeals.some((a) => a.status === "PENDING");
  const canAppeal = Boolean(
    eligibility && (eligibility.isRestricted || eligibility.noShowCount60d > 0)
  );

  return (
    <div className="space-y-6">
      {params.notice === "admin_only" && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800">
          <T k="acc.adminOnlyNotice" />
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <UserCircle className="h-7 w-7" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                {user.name}
              </h2>
              <CampusVerifiedBadge verified={user.isCampusVerified} />
            </div>
            <p className="text-xs text-slate-500">
              <T k="common.matric" />:{" "}
              <span className="font-mono font-semibold text-slate-700">
                {user.matricNo}
              </span>{" "}
              · {user.email}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              <T k="campus.immutableNote" />
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link
            href="/catalogue"
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <T k="home.browseBtn" />
          </Link>
          <Link
            href="/submit-book"
            className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <T k="cat.submitBtn" />
          </Link>
        </div>
      </div>

      {/* Pending USM Campus Email OTP Verification */}
      {!user.isCampusVerified && (
        <section className="space-y-2">
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            <p className="font-bold">
              <T k="campus.pendingBannerTitle" />
            </p>
            <p className="mt-0.5">
              <T k="campus.pendingBannerDesc" />
            </p>
          </div>
          <CampusOtpVerificationCard
            initialOtp={{
              code: otpState?.campusOtpCode ?? null,
              expiresAt: otpState?.campusOtpExpiresAt
                ? otpState.campusOtpExpiresAt.toISOString()
                : null,
              recipientEmail: user.email,
            }}
          />
        </section>
      )}

      {/* Borrowing Eligibility Summary */}
      {eligibility && (
        <>
          <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div
              className={`rounded-xl border p-5 shadow-xs ${
                eligibility.eligible
                  ? "border-emerald-200 bg-emerald-50/70"
                  : "border-rose-200 bg-rose-50/70"
              }`}
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <T k="acc.eligibility" />
                </p>
                {eligibility.eligible ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                ) : (
                  <ShieldAlert className="h-5 w-5 text-rose-600" />
                )}
              </div>
              <p
                className={`mt-2 text-xl font-bold ${
                  eligibility.eligible ? "text-emerald-800" : "text-rose-800"
                }`}
              >
                {eligibility.eligible ? <T k="acc.eligible" /> : <T k="acc.blocked" />}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                {eligibility.eligible ? (
                  <T k="acc.slotsAvailable" vars={{ n: eligibility.remainingSlots }} />
                ) : (
                  <T k="acc.blockingRulesCount" vars={{ n: eligibility.reasons.length }} />
                )}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <T k="credit.scoreLabel" />
                </p>
                <Award className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <p className="text-3xl font-bold tabular-nums text-slate-900">
                  {eligibility.creditScore}
                  <span className="text-sm font-medium text-slate-400">
                    /{CREDIT_SCORE_MAX}
                  </span>
                </p>
                <CreditTierBadge score={eligibility.creditScore} showDiscount />
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {eligibility.creditTier.discountPercent > 0 ? (
                  <T
                    k="credit.discountOff"
                    vars={{ p: eligibility.creditTier.discountPercent }}
                  />
                ) : (
                  <T k="credit.discountFull" />
                )}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <T k="acc.occupiedSlots" />
                </p>
                <BookOpen className="h-4 w-4 text-teal-600" />
              </div>
              <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
                {eligibility.occupiedSlots} / {eligibility.maxSlots}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                <T k="acc.occupiedSlotsSub" />
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <T k="acc.noShows" />
                </p>
                <AlertTriangle
                  className={`h-4 w-4 ${
                    eligibility.noShowCount60d >= 2
                      ? "text-rose-600"
                      : eligibility.noShowCount60d === 1
                      ? "text-amber-600"
                      : "text-slate-400"
                  }`}
                />
              </div>
              <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
                {eligibility.noShowCount60d}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                <T k="acc.noShowsSub" />
              </p>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-slate-50/90 px-4 py-3 text-xs text-slate-700 space-y-1">
            {eligibility.creditTier.highValueBlocked && (
              <p className="font-semibold text-rose-700">
                <T k="credit.highRiskNotice" />
              </p>
            )}
            <p className="font-semibold text-slate-800">
              <T k="credit.rulesTitle" />
            </p>
            <p className="text-[11px] text-slate-600">
              <T k="credit.tiersSummary" />
            </p>
            <p className="text-[11px] text-slate-600">
              <T k="credit.deltasSummary" />
            </p>
            <p className="text-[11px] text-teal-800">
              <T k="credit.liabilityNote" />
            </p>
          </section>
        </>
      )}

      {/* Academic & Reading Profile for AI Recommendations */}
      <AcademicProfileCard
        initialSchool={user.usmSchool}
        initialMajor={user.major}
        initialGenres={parseFavoriteGenres(user.favoriteGenres)}
        initialBio={user.readingBio}
      />

      {/* Exact Blocking Reasons */}
      {eligibility && eligibility.reasons.length > 0 && (
        <section className="rounded-xl border border-rose-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-rose-900">
            <T k="acc.whyBlocked" />
          </h3>
          <ul className="mt-3 space-y-2">
            {eligibility.reasons.map((reason) => (
              <li
                key={reason.code}
                className="flex items-start gap-2.5 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-900"
              >
                <span className="mt-0.5 rounded bg-rose-200 px-1.5 py-0.5 font-mono text-[10px] font-bold text-rose-900">
                  {reason.code}
                </span>
                <span>
                  <TReason code={reason.code} fallback={reason.message} />
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Active Slot Loans */}
      {eligibility && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-base font-semibold text-slate-900">
            <T k="acc.activeLoanSlots" /> ({eligibility.occupiedSlots} / {eligibility.maxSlots})
          </h3>
          {eligibility.activeLoans.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500">
              <T k="acc.noActiveLoans" />
            </p>
          ) : (
            <div className="mt-3 divide-y divide-slate-100">
              {eligibility.activeLoans.map((loan) => (
                <div
                  key={loan.id}
                  className="flex flex-col justify-between gap-2 py-3 text-xs sm:flex-row sm:items-center"
                >
                  <div>
                    <Link
                      href={`/catalogue/${loan.copyId}`}
                      className="font-mono font-semibold text-emerald-700 hover:underline"
                    >
                      {loan.copyId}
                    </Link>
                    <p className="text-sm font-medium text-slate-900">
                      {loan.bookTitle}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-slate-500">
                      {loan.dueDate ? (
                        <>
                          <T k="common.due" />: <TDate value={loan.dueDate} />
                        </>
                      ) : (
                        <>
                          <T k="common.pickupBy" />: <TDate value={loan.pickupDeadline} />
                        </>
                      )}
                    </span>
                    <StatusBadge status={loan.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Appeal Submission + Restriction Status */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              <T k="acc.submitAppeal" />
            </h3>
            <p className="text-xs text-slate-500">
              <T k="acc.appealSub" />
            </p>
          </div>
          <AppealForm canAppeal={canAppeal} hasPendingAppeal={hasPendingAppeal} />
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              <T k="acc.restrictionHistory" />
            </h3>
            <p className="text-xs text-slate-500">
              <T k="acc.restrictionHistorySub" />
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs space-y-1">
            <p>
              <span className="font-semibold text-slate-700">
                <T k="acc.tempRestriction" />
              </span>{" "}
              {eligibility?.isTemporarilyRestricted ? (
                <>
                  <T k="common.due" />: <TDate value={eligibility.restrictedUntil} />
                </>
              ) : (
                <T k="common.none" />
              )}
            </p>
            <p>
              <span className="font-semibold text-slate-700">
                <T k="acc.restrictedList" />
              </span>{" "}
              {user.isRestrictedList ? (
                <T k="acc.restrictedListYes" />
              ) : (
                <T k="common.no" />
              )}
            </p>
            {user.restrictionReason && (
              <p>
                <span className="font-semibold text-slate-700">
                  <T k="acc.noteReason" />
                </span>{" "}
                {user.restrictionReason}
              </p>
            )}
          </div>

          {appeals.length === 0 ? (
            <p className="text-xs text-slate-500">
              <T k="acc.noAppeals" />
            </p>
          ) : (
            <div className="space-y-2.5">
              {appeals.map((appeal) => (
                <div
                  key={appeal.id}
                  className="rounded-lg border border-slate-200 p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">
                      <TDate value={appeal.createdAt} withTime />
                    </span>
                    <StatusBadge status={appeal.status} />
                  </div>
                  <p className="mt-1.5 text-slate-800">{appeal.reason}</p>
                  {appeal.adminNotes && (
                    <p className="mt-1.5 rounded bg-slate-50 px-2 py-1 text-slate-600">
                      <span className="font-semibold">
                        <T k="acc.adminNote" />
                      </span>{" "}
                      {appeal.adminNotes}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Recent Notifications */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="text-base font-semibold text-slate-900">
          <T k="acc.recentNotifications" />
        </h3>
        {notifications.length === 0 ? (
          <p className="mt-2 text-xs text-slate-500">
            <T k="acc.noNotifications" />
          </p>
        ) : (
          <div className="mt-3 divide-y divide-slate-100">
            {notifications.map((n) => (
              <div key={n.id} className="py-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">{n.title}</span>
                  <span className="text-[11px] text-slate-400">
                    <TDate value={n.createdAt} withTime />
                  </span>
                </div>
                <p className="mt-0.5 text-slate-600">{n.message}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
