import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { CopyStatus, NotificationType, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { requireApiAuth } from "@/lib/auth";
import {
  bookSubmitApiSchema,
  FALLBACK_BOOK_IMAGE,
  isValidPhotoUrl,
  validateBookSuitability,
} from "@/lib/constraints";
import { formatRM } from "@/lib/format";

export async function POST(request: Request) {
  const auth = await requireApiAuth(Role.STUDENT);
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = bookSubmitApiSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ??
            "Please check the book submission fields and try again.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const data = parsed.data;

    if (!isValidPhotoUrl(data.conditionPhotoUrl)) {
      return NextResponse.json(
        { error: "Invalid condition photo path. Please upload an image using the form uploader." },
        { status: 400 }
      );
    }

    const suitabilityErrors = validateBookSuitability({
      title: data.title,
      description: data.description,
      conditionNotes: data.conditionNotes,
      category: data.category,
    });

    if (suitabilityErrors.length > 0) {
      return NextResponse.json(
        {
          error: suitabilityErrors[0],
          suitabilityErrors,
        },
        { status: 400 }
      );
    }

    const year = new Date().getFullYear();
    const rand = crypto.randomBytes(2).toString("hex").toUpperCase();
    const pendingCopyId = `PEND-${year}-${rand}`;

    const admins = await prisma.user.findMany({
      where: { role: Role.ADMIN },
      select: { id: true },
    });

    const created = await prisma.$transaction(async (tx) => {
      const copy = await tx.bookCopy.create({
        data: {
          copyId: pendingCopyId,
          ownerId: auth.user.id,
          title: data.title,
          author: data.author,
          isbn: data.isbn ? data.isbn : null,
          category: data.category,
          description: data.description,
          originalRetailPriceSen: data.originalRetailPriceSen,
          conditionGrade: data.conditionGrade,
          approvedValueSen: data.approvedValueSen,
          lengthCm: data.lengthCm,
          widthCm: data.widthCm,
          thicknessCm: data.thicknessCm,
          conditionNotes: data.conditionNotes,
          conditionPhotoUrl: data.conditionPhotoUrl || FALLBACK_BOOK_IMAGE,
          shelfLocation: null,
          status: CopyStatus.PENDING_INSPECTION,
        },
      });

      if (admins.length > 0) {
        await tx.notification.createMany({
          data: admins.map((admin) => ({
            userId: admin.id,
            type: NotificationType.SYSTEM,
            title: "New Book Submission Pending Inspection",
            message: `${auth.user.name} (${auth.user.matricNo}) submitted "${copy.title}" (${formatRM(copy.approvedValueSen)}) for intake inspection.`,
          })),
        });
      }

      await auditLog(
        {
          actorId: auth.user.id,
          actionType: "COPY_SUBMITTED",
          entityType: "BookCopy",
          entityId: copy.id,
          summary: `Submitted "${copy.title}" (${pendingCopyId}, retail ${formatRM(copy.originalRetailPriceSen)}, grade ${copy.conditionGrade}, est. ${formatRM(copy.approvedValueSen)}, ${copy.lengthCm}×${copy.widthCm}×${copy.thicknessCm} cm) as PENDING_INSPECTION.`,
        },
        tx
      );

      return copy;
    });

    return NextResponse.json({ book: created }, { status: 201 });
  } catch (error) {
    console.error("Submit book error:", error);
    return NextResponse.json(
      { error: "Unable to submit book copy right now." },
      { status: 500 }
    );
  }
}
