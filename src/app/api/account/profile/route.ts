import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { requireApiAuth } from "@/lib/auth";
import { updateAcademicProfileSchema } from "@/lib/constraints";

export async function PATCH(request: Request) {
  const auth = await requireApiAuth(Role.STUDENT);
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = updateAcademicProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ??
            "Invalid academic & reading profile details.",
        },
        { status: 400 }
      );
    }

    const { usmSchool, major, favoriteGenres, readingBio } = parsed.data;
    const uniqueGenres = Array.from(new Set(favoriteGenres.map((g) => g.trim()).filter(Boolean)));

    // Strictly update ONLY academic & reading preference fields;
    // email, matricNo, role, and creditScore remain immutable here.
    const updated = await prisma.user.update({
      where: { id: auth.user.id },
      data: {
        usmSchool: usmSchool ? usmSchool : null,
        major: major ? major : null,
        favoriteGenres: JSON.stringify(uniqueGenres),
        readingBio: readingBio ? readingBio : null,
      },
      select: {
        usmSchool: true,
        major: true,
        favoriteGenres: true,
        readingBio: true,
      },
    });

    await auditLog({
      actorId: auth.user.id,
      actionType: "PROFILE_PREFERENCES_UPDATED",
      entityType: "User",
      entityId: auth.user.id,
      summary: `Updated academic & reading profile (school: ${updated.usmSchool ?? "none"}, major: ${updated.major ?? "none"}, genres: ${uniqueGenres.length}).`,
    });

    return NextResponse.json({
      ok: true,
      profile: {
        usmSchool: updated.usmSchool,
        major: updated.major,
        favoriteGenres: uniqueGenres,
        readingBio: updated.readingBio,
      },
    });
  } catch (error) {
    console.error("Update academic profile error:", error);
    return NextResponse.json(
      { error: "Unable to save academic & reading profile." },
      { status: 500 }
    );
  }
}
