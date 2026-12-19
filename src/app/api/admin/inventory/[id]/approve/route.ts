import { NextResponse } from "next/server";
import { CopyStatus, NotificationType, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { requireApiAuth } from "@/lib/auth";
import { adminIntakeApproveSchema } from "@/lib/constraints";
import { formatRM } from "@/lib/format";
import { CREDIT_DELTA } from "@/lib/credit";
import { applyCreditScoreChange } from "@/lib/credit-service";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(Role.ADMIN);
  if (auth.response) return auth.response;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = adminIntakeApproveSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid approval details." },
        { status: 400 }
      );
    }

    const existing = await prisma.bookCopy.findUnique({
      where: { id },
      include: { owner: { select: { id: true, name: true, matricNo: true } } },
    });
    if (!existing) {
      return NextResponse.json({ error: "Book copy not found." }, { status: 404 });
    }
    if (existing.status !== CopyStatus.PENDING_INSPECTION) {
      return NextResponse.json(
        { error: `Only PENDING_INSPECTION copies can be approved (current: ${existing.status}).` },
        { status: 400 }
      );
    }

    const duplicate = await prisma.bookCopy.findFirst({
      where: {
        copyId: parsed.data.copyId,
        NOT: { id },
      },
      select: { id: true },
    });
    if (duplicate) {
      return NextResponse.json(
        { error: `Copy ID "${parsed.data.copyId}" is already assigned to another book.` },
        { status: 409 }
      );
    }

    const effectiveRetailPriceSen =
      parsed.data.originalRetailPriceSen ?? existing.originalRetailPriceSen;
    const effectiveConditionGrade =
      parsed.data.conditionGrade ?? existing.conditionGrade;

    if (parsed.data.approvedValueSen > effectiveRetailPriceSen) {
      return NextResponse.json(
        {
          error:
            "Approved replacement value cannot exceed the original retail price.",
        },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const copy = await tx.bookCopy.update({
        where: { id },
        data: {
          copyId: parsed.data.copyId,
          originalRetailPriceSen: effectiveRetailPriceSen,
          conditionGrade: effectiveConditionGrade,
          approvedValueSen: parsed.data.approvedValueSen,
          shelfLocation: parsed.data.shelfLocation,
          conditionNotes: parsed.data.conditionNotes ?? existing.conditionNotes,
          status: CopyStatus.AVAILABLE,
        },
      });

      await tx.notification.create({
        data: {
          userId: existing.ownerId,
          type: NotificationType.SYSTEM,
          title: `Book Approved: ${copy.copyId}`,
          message: `"${copy.title}" passed inspection and is now AVAILABLE on ${copy.shelfLocation} (retail: ${formatRM(copy.originalRetailPriceSen)}, grade: ${copy.conditionGrade}, approved replacement value: ${formatRM(copy.approvedValueSen)}).`,
        },
      });

      await auditLog(
        {
          actorId: auth.user.id,
          actionType: "COPY_INTAKE_APPROVED",
          entityType: "BookCopy",
          entityId: copy.id,
          summary: `Approved "${copy.title}" as ${copy.copyId} (retail ${formatRM(copy.originalRetailPriceSen)}, ${copy.conditionGrade}, approved ${formatRM(copy.approvedValueSen)}) at ${copy.shelfLocation}.`,
        },
        tx
      );

      await applyCreditScoreChange({
        userId: existing.ownerId,
        actorId: auth.user.id,
        delta: CREDIT_DELTA.BOOK_APPROVED,
        reason: `Book submission approved to AVAILABLE (${copy.copyId})`,
        entityType: "BookCopy",
        entityId: copy.id,
        tx,
      });

      return copy;
    });

    return NextResponse.json({ book: updated });
  } catch (error) {
    console.error("Approve intake error:", error);
    return NextResponse.json(
      { error: "Unable to approve book submission." },
      { status: 500 }
    );
  }
}
