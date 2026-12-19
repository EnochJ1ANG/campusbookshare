import { NextResponse } from "next/server";
import { CopyStatus, type Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const VALID_STATUSES = new Set<string>(Object.values(CopyStatus));

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") ?? "").trim();
    const category = (searchParams.get("category") ?? "").trim();
    const status = (searchParams.get("status") ?? "").trim();

    const where: Prisma.BookCopyWhereInput = {};

    if (q) {
      where.OR = [
        { title: { contains: q, mode: "insensitive" } },
        { author: { contains: q, mode: "insensitive" } },
        { isbn: { contains: q, mode: "insensitive" } },
        { copyId: { contains: q, mode: "insensitive" } },
      ];
    }

    if (category && category !== "ALL") {
      where.category = category;
    }

    if (status && status !== "ALL" && VALID_STATUSES.has(status)) {
      where.status = status as CopyStatus;
    }

    const [books, categoryRows] = await Promise.all([
      prisma.bookCopy.findMany({
        where,
        include: {
          owner: { select: { id: true, name: true, matricNo: true } },
        },
        orderBy: { copyId: "asc" },
      }),
      prisma.bookCopy.findMany({
        select: { category: true },
        distinct: ["category"],
        orderBy: { category: "asc" },
      }),
    ]);

    return NextResponse.json({
      books,
      categories: categoryRows.map((c) => c.category),
      total: books.length,
    });
  } catch (error) {
    console.error("Catalogue GET error:", error);
    return NextResponse.json(
      { error: "Unable to load book catalogue." },
      { status: 500 }
    );
  }
}
