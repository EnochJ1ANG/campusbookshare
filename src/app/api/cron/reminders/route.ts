import { NextResponse } from "next/server";
import { runReminderSweep } from "@/lib/reminders";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (cronSecret) {
    const authHeader = request.headers.get("authorization") ?? "";
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json(
        { error: "Unauthorized cron request." },
        { status: 401 }
      );
    }
  }

  try {
    const result = await runReminderSweep(null);
    return NextResponse.json({
      ok: true,
      triggeredAt: new Date().toISOString(),
      ...result,
    });
  } catch (error) {
    console.error("Cron reminder sweep failed:", error);
    return NextResponse.json(
      { error: "Cron reminder sweep failed." },
      { status: 500 }
    );
  }
}
