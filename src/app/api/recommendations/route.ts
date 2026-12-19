import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getRecommendationsForUser } from "@/lib/ai-recommender";
import type { Lang } from "@/lib/translations";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const lang: Lang = searchParams.get("lang") === "zh" ? "zh" : "en";
    const seedParam = Number.parseInt(searchParams.get("seed") ?? "0", 10);
    const seed = Number.isFinite(seedParam) && seedParam > 0 ? seedParam : 0;

    const user = await getCurrentUser();
    const result = await getRecommendationsForUser(user, lang, seed);

    return NextResponse.json(result, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Recommendations API error:", error);
    return NextResponse.json(
      { error: "Unable to load recommendations right now." },
      { status: 500 }
    );
  }
}
