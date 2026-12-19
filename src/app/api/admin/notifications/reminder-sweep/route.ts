import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { requireApiAuth } from "@/lib/auth";
import { runReminderSweep } from "@/lib/reminders";

export async function POST() {
  const auth = await requireApiAuth(Role.ADMIN);
  if (auth.response) return auth.response;

  try {
    const result = await runReminderSweep(auth.user.id);
    return NextResponse.json(result);
  } catch (error) {
    console.error("Reminder sweep error:", error);
    return NextResponse.json(
      { error: "Unable to run due-date reminder sweep." },
      { status: 500 }
    );
  }
}
