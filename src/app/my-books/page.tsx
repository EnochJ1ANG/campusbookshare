import Link from "next/link";
import { BookPlus } from "lucide-react";
import { requirePageAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getIdleDays } from "@/lib/constraints";
import { MyBooksClient } from "@/components/MyBooksClient";
import { T } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function MyBooksPage() {
  const user = await requirePageAuth("STUDENT", "/my-books");

  const books = await prisma.bookCopy.findMany({
    where: { ownerId: user.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            <T k="myBooks.title" /> ({books.length})
          </h2>
          <p className="text-sm text-slate-600">
            <T k="myBooks.subtitle" />
          </p>
        </div>
        <Link
          href="/submit-book"
          className="inline-flex items-center gap-2 self-start rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
        >
          <BookPlus className="h-4 w-4" />
          <T k="myBooks.submitAnother" />
        </Link>
      </div>

      <MyBooksClient
        books={books.map((b) => ({
          id: b.id,
          copyId: b.copyId,
          title: b.title,
          author: b.author,
          category: b.category,
          shelfLocation: b.shelfLocation,
          approvedValueSen: b.approvedValueSen,
          conditionPhotoUrl: b.conditionPhotoUrl,
          status: b.status,
          lastLoanedAt: b.lastLoanedAt ? b.lastLoanedAt.toISOString() : null,
          idleDays: getIdleDays(b),
          idleFlaggedAt: b.idleFlaggedAt ? b.idleFlaggedAt.toISOString() : null,
          idleNoticeDeadline: b.idleNoticeDeadline
            ? b.idleNoticeDeadline.toISOString()
            : null,
          ownerConsentAction: b.ownerConsentAction,
          ownerConsentAt: b.ownerConsentAt ? b.ownerConsentAt.toISOString() : null,
        }))}
      />
    </div>
  );
}
