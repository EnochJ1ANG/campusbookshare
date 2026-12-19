import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { requireApiAuth } from "@/lib/auth";
import { syncOverdueLoans } from "@/lib/circulation";

export async function POST() {
  const auth = await requireApiAuth(Role.ADMIN);
  if (auth.response) return auth.response;

  try {
    const result = await syncOverdueLoans(auth.user.id);
    return NextResponse.json(result);
  } catch (error) {
    console.error("Sync overdue error:", error);
    return NextResponse.json(
      { error: "Unable to synchronize overdue loans." },
      { status: 500 }
    );
  }
}
