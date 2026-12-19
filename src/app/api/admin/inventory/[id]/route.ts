import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { requireApiAuth } from "@/lib/auth";
import { adminShelfUpdateSchema } from "@/lib/constraints";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(Role.ADMIN);
  if (auth.response) return auth.response;

  const { id } = await context.params;
  const book = await prisma.bookCopy.findUnique({
    where: { id },
    include: {
      owner: { select: { name: true, matricNo: true, email: true } },
      loans: {
        orderBy: { reservedAt: "desc" },
        include: {
          borrower: { select: { name: true, matricNo: true } },
          deposit: true,
        },
      },
    },
  });

  if (!book) {
    return NextResponse.json({ error: "Book copy not found." }, { status: 404 });
  }

  const auditLogs = await prisma.auditLog.findMany({
    where: { entityType: "BookCopy", entityId: id },
    include: { actor: { select: { name: true, role: true } } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ book, auditLogs });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(Role.ADMIN);
  if (auth.response) return auth.response;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = adminShelfUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid shelf location." },
        { status: 400 }
      );
    }

    const existing = await prisma.bookCopy.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Book copy not found." }, { status: 404 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const copy = await tx.bookCopy.update({
        where: { id },
        data: {
          shelfLocation: parsed.data.shelfLocation,
          ...(parsed.data.conditionNotes
            ? { conditionNotes: parsed.data.conditionNotes }
            : {}),
        },
      });

      await auditLog(
        {
          actorId: auth.user.id,
          actionType: "COPY_SHELF_UPDATED",
          entityType: "BookCopy",
          entityId: copy.id,
          summary: `Updated shelf location for ${copy.copyId} from "${existing.shelfLocation ?? "Unassigned"}" to "${copy.shelfLocation}".`,
        },
        tx
      );

      return copy;
    });

    return NextResponse.json({ book: updated });
  } catch (error) {
    console.error("Shelf update error:", error);
    return NextResponse.json(
      { error: "Unable to update shelf location." },
      { status: 500 }
    );
  }
}
