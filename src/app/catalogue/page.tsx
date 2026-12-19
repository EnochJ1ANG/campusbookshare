import Link from "next/link";
import { CopyStatus, type Prisma } from "@prisma/client";
import { ArrowRight, BookPlus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { BookCoverImage } from "@/components/BookCoverImage";
import { StatusBadge } from "@/components/StatusBadge";
import { CatalogueFilters } from "@/components/CatalogueFilters";
import { T, TCategory, TConditionGrade, TDate } from "@/lib/i18n";
import { formatRM } from "@/lib/format";
import {
  getIdleDays,
  isBookIdleCandidate,
} from "@/lib/constraints";

export const dynamic = "force-dynamic";

const VALID_STATUSES = new Set<string>(Object.values(CopyStatus));

export default async function CataloguePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; status?: string }>;
}) {
  const params = await searchParams;
  const q = (params.q ?? "").trim();
  const category = (params.category ?? "ALL").trim() || "ALL";
  const status = (params.status ?? "ALL").trim() || "ALL";

  const where: Prisma.BookCopyWhereInput = {};
  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { author: { contains: q, mode: "insensitive" } },
      { isbn: { contains: q, mode: "insensitive" } },
      { copyId: { contains: q, mode: "insensitive" } },
    ];
  }
  if (category !== "ALL") where.category = category;
  if (status !== "ALL" && VALID_STATUSES.has(status)) {
    where.status = status as CopyStatus;
  }

  const [books, allCategories, groupedStatuses] = await Promise.all([
    prisma.bookCopy.findMany({
      where,
      include: {
        owner: { select: { name: true, matricNo: true } },
      },
      orderBy: { copyId: "asc" },
    }),
    prisma.bookCopy.findMany({
      select: { category: true },
      distinct: ["category"],
      orderBy: { category: "asc" },
    }),
    prisma.bookCopy.groupBy({
      by: ["status"],
      _count: { status: true },
    }),
  ]);

  const categories = allCategories.map((c) => c.category);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            <T k="cat.title" />
          </h2>
          <p className="text-sm text-slate-600">
            <T k="cat.subtitle" vars={{ n: books.length }} />
          </p>
        </div>
        <Link
          href="/submit-book"
          className="inline-flex items-center gap-2 self-start rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
        >
          <BookPlus className="h-4 w-4" />
          <T k="cat.submitBtn" />
        </Link>
      </div>

      {/* Status chips */}
      <div className="flex flex-wrap gap-2">
        {groupedStatuses.map((row) => (
          <Link
            key={row.status}
            href={`/catalogue?status=${row.status}`}
            className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs shadow-xs transition ${
              status === row.status
                ? "border-emerald-300 bg-emerald-50"
                : "border-slate-200 bg-white hover:bg-slate-50"
            }`}
          >
            <StatusBadge status={row.status} />
            <span className="font-semibold text-slate-700">
              {row._count.status}
            </span>
          </Link>
        ))}
      </div>

      <CatalogueFilters
        initialQ={q}
        initialCategory={category}
        initialStatus={status}
        categories={categories}
      />

      {books.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
          <p className="text-sm font-semibold text-slate-800">
            <T k="cat.noMatches" />
          </p>
          <p className="mt-1 text-xs text-slate-500">
            <T k="cat.noMatchesSub" />
          </p>
          <Link
            href="/catalogue"
            className="mt-4 inline-flex rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <T k="cat.resetFilters" />
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {books.map((book) => {
            const idleDays = getIdleDays(book);
            const idleCandidate = isBookIdleCandidate(book);

            return (
              <Link
                key={book.id}
                href={`/catalogue/${book.id}`}
                className="group flex flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-emerald-400 hover:shadow-sm"
              >
                <div className="flex gap-4">
                  <BookCoverImage
                    src={book.conditionPhotoUrl}
                    alt={book.title}
                    className="h-28 w-20 shrink-0 rounded-lg border border-slate-200 object-cover"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-start justify-between gap-1.5">
                      <span className="font-mono text-[11px] font-semibold text-emerald-700">
                        {book.copyId}
                      </span>
                      <StatusBadge status={book.status} />
                    </div>
                    <h3 className="line-clamp-2 text-sm font-semibold text-slate-900 group-hover:text-emerald-800">
                      {book.title}
                    </h3>
                    <p className="truncate text-xs text-slate-500">
                      {book.author}
                    </p>
                    <p className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-teal-700">
                      <TCategory value={book.category} />
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                        <TConditionGrade value={book.conditionGrade} />
                      </span>
                    </p>
                  </div>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-slate-100 pt-3 text-xs">
                  <div>
                    <dt className="text-slate-400"><T k="val.approvedShort" /></dt>
                    <dd className="font-semibold text-slate-900">
                      {formatRM(book.approvedValueSen)}{" "}
                      <span className="text-[10px] font-normal text-slate-400 line-through">
                        {formatRM(book.originalRetailPriceSen)}
                      </span>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-400"><T k="cat.shelfLocation" /></dt>
                    <dd className="font-medium text-slate-700">
                      {book.shelfLocation ?? <T k="common.unassigned" />}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">ISBN</dt>
                    <dd className="truncate font-mono text-[11px] text-slate-600">
                      {book.isbn ?? "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-400"><T k="common.dimensionsShort" /></dt>
                    <dd className="font-mono text-[11px] text-slate-700">
                      {book.lengthCm}×{book.widthCm}×{book.thicknessCm} cm
                    </dd>
                  </div>
                </dl>

                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px]">
                  <span className="text-slate-500">
                    {book.lastLoanedAt ? (
                      <>
                        <T k="cat.lastLoaned" /> <TDate value={book.lastLoanedAt} />
                      </>
                    ) : (
                      <T k="cat.noLoansYet" />
                    )}
                    {idleCandidate && (
                      <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 font-semibold text-amber-800">
                        <T k="cat.idleBadge" vars={{ d: idleDays }} />
                      </span>
                    )}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 group-hover:translate-x-0.5 transition">
                    <T k="cat.details" />
                    <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
