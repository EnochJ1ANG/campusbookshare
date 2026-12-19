import { requirePageAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminSubNav } from "@/components/AdminSubNav";
import { T } from "@/lib/i18n";
import { AdminInventoryClient } from "@/components/AdminInventoryClient";

export const dynamic = "force-dynamic";

export default async function AdminInventoryPage() {
  await requirePageAuth("ADMIN", "/admin/inventory");

  const books = await prisma.bookCopy.findMany({
    include: {
      owner: { select: { name: true, matricNo: true } },
    },
    orderBy: { copyId: "asc" },
  });

  const year = new Date().getFullYear();
  let maxSeq = 0;
  for (const b of books) {
    const m = b.copyId.match(/^CBS-(\d{4})-(\d+)$/);
    if (m && Number(m[1]) === year) {
      maxSeq = Math.max(maxSeq, Number.parseInt(m[2], 10));
    }
  }
  const suggestedNextCopyId = `CBS-${year}-${String(maxSeq + 1).padStart(4, "0")}`;

  const mapped = books.map((b) => ({
    id: b.id,
    copyId: b.copyId,
    title: b.title,
    author: b.author,
    category: b.category,
    originalRetailPriceSen: b.originalRetailPriceSen,
    conditionGrade: b.conditionGrade,
    approvedValueSen: b.approvedValueSen,
    lengthCm: b.lengthCm,
    widthCm: b.widthCm,
    thicknessCm: b.thicknessCm,
    conditionNotes: b.conditionNotes,
    shelfLocation: b.shelfLocation,
    status: b.status,
    createdAt: b.createdAt.toISOString(),
    owner: b.owner,
  }));

  const pendingCopies = mapped.filter((b) => b.status === "PENDING_INSPECTION");

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          <T k="inv.title" />
        </h2>
        <p className="text-sm text-slate-600">
          <T k="inv.subtitle" />
        </p>
      </div>

      <AdminSubNav />

      <AdminInventoryClient
        pendingCopies={pendingCopies}
        allCopies={mapped}
        suggestedNextCopyId={suggestedNextCopyId}
      />
    </div>
  );
}
