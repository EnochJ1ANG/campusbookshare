import { NextResponse } from "next/server";
import { isDemoModeEnabled } from "@/lib/demo-mode";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    { demoMode: isDemoModeEnabled() },
    { headers: { "Cache-Control": "no-store" } }
  );
}
