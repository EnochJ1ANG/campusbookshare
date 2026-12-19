import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { checkBorrowingEligibility } from "@/lib/eligibility";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ user: null, eligibility: null });
  }
  const eligibility =
    user.role === "STUDENT" ? await checkBorrowingEligibility(user.id) : null;
  return NextResponse.json({ user, eligibility });
}
