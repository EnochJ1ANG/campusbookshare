import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  MapPin,
  Ruler,
  User,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { checkBorrowingEligibility } from "@/lib/eligibility";
import { calculateDiscountedDeposit } from "@/lib/credit";
import { BookCoverImage } from "@/components/BookCoverImage";
import { CreditTierBadge } from "@/components/CreditTierBadge";
import { QrCodeBadge } from "@/components/QrCodeBadge";
import { AskOwnerButton } from "@/components/AskOwnerButton";
import { ReserveBookCard } from "@/components/ReserveBookCard";
import { StatusBadge } from "@/components/StatusBadge";
import { T, TCategory, TConditionGrade, TDate } from "@/lib/i18n";
import { formatRM } from "@/lib/format";
import {
  getIdleDays,
  isBookIdleCandidate,
} from "@/lib/constraints";

export const dynamic = "force-dynamic";

export default async function BookDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const book = await prisma.bookCopy.findFirst({
    where: {
      OR: [{ id }, { copyId: id }],
    },
    include: {
      owner: { select: { name: true, matricNo: true } },
    },
  });

  if (!book) {
    notFound();
  }

  const user = await getCurrentUser();
  const eligibility =
    user?.role === "STUDENT"
      ? await checkBorrowingEligibility(user.id, {
          approvedValueSen: book.approvedValueSen,
          copyId: book.copyId,
        })
      : null;

  const personalizedDeposit =
    user?.role === "STUDENT" && eligibility
      ? calculateDiscountedDeposit(book.approvedValueSen, eligibility.creditScore)
      : null;

  const idleDays = getIdleDays(book);
  const idleCandidate = isBookIdleCandidate(book);

  return (
    <div className="space-y-6">
      <Link
        href="/catalogue"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-emerald-700"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <T k="cat.backToCatalogue" />
      </Link>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Photo & QR Code */}
        <div className="space-y-4 lg:col-span-4">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 shadow-xs">
            <BookCoverImage
              src={book.conditionPhotoUrl}
              alt={book.title}
              className="aspect-[3/4] w-full rounded-xl border border-slate-100 object-cover"
            />
          </div>

          <div className="flex justify-center">
            <QrCodeBadge copyId={book.copyId} />
          </div>

          {user && user.id !== book.ownerId && (
            <AskOwnerButton bookCopyId={book.id} />
          )}
        </div>

        {/* Right: Metadata & Eligibility */}
        <div className="space-y-5 lg:col-span-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-md bg-emerald-50 px-2.5 py-1 font-mono text-xs font-bold text-emerald-800 border border-emerald-200">
                {book.copyId}
              </span>
              <StatusBadge status={book.status} />
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                <TCategory value={book.category} />
              </span>
              {idleCandidate && (
                <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                  <T k="cat.idleCandidateBadge" vars={{ d: idleDays }} />
                </span>
              )}
            </div>

            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                {book.title}
              </h2>
              <p className="mt-1 text-sm text-slate-600">{book.author}</p>
            </div>

            <p className="text-sm leading-relaxed text-slate-700">
              {book.description}
            </p>

            <dl className="grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
              <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3.5">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
                  <T k="cat.depositValue" />
                </dt>
                <dd className="mt-1 text-2xl font-bold tabular-nums text-emerald-900">
                  {formatRM(book.approvedValueSen)}
                </dd>
                <dd className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-emerald-800/90">
                  <span>
                    <T k="val.retailShort" />: <span className="font-semibold">{formatRM(book.originalRetailPriceSen)}</span>
                  </span>
                  <span className="rounded border border-emerald-200 bg-white px-1.5 py-0.5 font-semibold text-emerald-800">
                    <TConditionGrade value={book.conditionGrade} />
                  </span>
                </dd>
                <dd className="mt-0.5 text-[11px] text-emerald-800/80">
                  <T k="cat.depositSub" />
                </dd>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <MapPin className="h-3.5 w-3.5 text-teal-600" />
                  <T k="cat.shelfLocation" />
                </dt>
                <dd className="mt-1 text-lg font-bold text-slate-900">
                  {book.shelfLocation ?? <T k="common.unassigned" />}
                </dd>
                <dd className="mt-0.5 text-[11px] text-slate-500">
                  <T k="cat.pickupHint" />
                </dd>
              </div>

              <div>
                <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-400">
                  <Ruler className="h-3.5 w-3.5" />
                  <T k="cat.dimensions" />
                </dt>
                <dd className="mt-1 font-mono text-sm font-semibold text-slate-800">
                  {book.lengthCm} cm × {book.widthCm} cm × {book.thicknessCm} cm
                </dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-slate-400">ISBN</dt>
                <dd className="mt-1 font-mono text-sm font-semibold text-slate-800">
                  {book.isbn ?? <T k="cat.notProvided" />}
                </dd>
              </div>

              <div>
                <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-400">
                  <User className="h-3.5 w-3.5" />
                  <T k="cat.owner" />
                </dt>
                <dd className="mt-1 text-sm font-medium text-slate-800">
                  {book.owner.name}{" "}
                  <span className="font-mono text-xs text-slate-500">
                    ({book.owner.matricNo})
                  </span>
                </dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-slate-400"><T k="cat.lastLoaned" /></dt>
                <dd className="mt-1 text-sm font-medium text-slate-800">
                  {book.lastLoanedAt ? (
                    <TDate value={book.lastLoanedAt} />
                  ) : (
                    <T k="cat.neverLoaned" />
                  )}
                </dd>
              </div>
            </dl>

            {personalizedDeposit && eligibility && (
              <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-teal-900">
                    <T k="credit.yourDepositTitle" />
                  </p>
                  <CreditTierBadge score={eligibility.creditScore} showScore showDiscount />
                </div>
                <div className="grid gap-2 text-xs sm:grid-cols-3">
                  <div className="rounded-lg border border-teal-100 bg-white px-3 py-2">
                    <p className="text-[10px] font-semibold uppercase text-slate-500">
                      <T k="credit.baseValue" />
                    </p>
                    <p className="mt-0.5 font-bold tabular-nums text-slate-900">
                      {formatRM(personalizedDeposit.baseValueSen)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-teal-100 bg-white px-3 py-2">
                    <p className="text-[10px] font-semibold uppercase text-slate-500">
                      <T k="credit.discountApplied" />
                    </p>
                    <p className="mt-0.5 font-bold tabular-nums text-emerald-700">
                      {personalizedDeposit.discountPercent > 0
                        ? `-${personalizedDeposit.discountPercent}% (-${formatRM(personalizedDeposit.savingsSen)})`
                        : "0%"}
                    </p>
                  </div>
                  <div className="rounded-lg border border-teal-200 bg-white px-3 py-2">
                    <p className="text-[10px] font-semibold uppercase text-teal-700">
                      <T k="credit.payableDeposit" />
                    </p>
                    <p className="mt-0.5 text-base font-bold tabular-nums text-teal-900">
                      {formatRM(personalizedDeposit.amountSen)}
                    </p>
                  </div>
                </div>
                <p className="text-[11px] leading-relaxed text-teal-900/85">
                  <T k="credit.liabilityNote" />
                </p>
              </div>
            )}

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                <T k="cat.conditionNotes" />
              </h3>
              <p className="mt-1 text-sm text-slate-700">{book.conditionNotes}</p>
            </div>
          </div>

          {/* Reserve & Live Borrowing Eligibility */}
          <ReserveBookCard
            book={{
              id: book.id,
              copyId: book.copyId,
              title: book.title,
              status: book.status,
              ownerId: book.ownerId,
              approvedValueSen: book.approvedValueSen,
              shelfLocation: book.shelfLocation,
            }}
            currentUserId={user?.id ?? null}
            currentUserRole={user?.role ?? null}
            eligibility={
              eligibility
                ? {
                    eligible: eligibility.eligible,
                    creditScore: eligibility.creditScore,
                    occupiedSlots: eligibility.occupiedSlots,
                    maxSlots: eligibility.maxSlots,
                    reasons: eligibility.reasons,
                  }
                : null
            }
          />
        </div>
      </div>
    </div>
  );
}
