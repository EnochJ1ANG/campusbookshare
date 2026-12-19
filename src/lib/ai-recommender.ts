import { CopyStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { AuthUser } from "@/lib/auth";
import { FALLBACK_BOOK_IMAGE } from "@/lib/constraints";
import {
  calculateDiscountedDeposit,
  HIGH_RISK_MAX_BOOK_VALUE_SEN,
} from "@/lib/credit";
import { parseFavoriteGenres } from "@/lib/profile-options";
import {
  translateCategory,
  translateUsmSchool,
  type Lang,
} from "@/lib/translations";

export interface RecommendedBookItem {
  id: string;
  copyId: string;
  title: string;
  author: string;
  category: string;
  conditionGrade: string;
  conditionPhotoUrl: string | null;
  shelfLocation: string | null;
  approvedValueSen: number;
  payableDepositSen: number;
  discountPercent: number;
  matchPercent: number;
  reason: string;
}

export interface RecommendationsResponse {
  mode: "GEMINI_AI" | "SMART_ENGINE";
  isPersonalized: boolean;
  needsProfile: boolean;
  highRiskFiltered: boolean;
  recommendations: RecommendedBookItem[];
}

interface CandidateCopy {
  id: string;
  copyId: string;
  ownerId: string;
  title: string;
  author: string;
  category: string;
  description: string;
  conditionGrade: string;
  conditionPhotoUrl: string | null;
  shelfLocation: string | null;
  approvedValueSen: number;
  lastLoanedAt: Date | null;
  _count: { loans: number };
}

const SCHOOL_KEYWORDS: Record<string, string[]> = {
  "School of Computer Sciences": [
    "computer",
    "software",
    "algorithm",
    "database",
    "operating",
    "system",
    "network",
    "ai",
    "artificial intelligence",
    "code",
    "programming",
  ],
  "School of Management": [
    "business",
    "economics",
    "management",
    "analytics",
    "finance",
    "habit",
    "productivity",
    "sustainability",
    "circular",
    "policy",
  ],
  "School of Mathematical Sciences": [
    "math",
    "algebra",
    "linear",
    "discrete",
    "algorithm",
    "graph",
    "logic",
    "statistics",
    "probability",
    "data",
  ],
  "School of Electrical & Electronic Engineering": [
    "engineering",
    "system",
    "network",
    "circuit",
    "signal",
    "embedded",
    "software",
    "math",
  ],
  "School of Humanities": [
    "history",
    "human",
    "society",
    "general reading",
    "culture",
    "ethics",
    "habit",
  ],
  "School of Biological Sciences": [
    "science",
    "sustainability",
    "circular",
    "biology",
    "ecology",
    "environment",
    "cradle",
  ],
  "School of Communication": [
    "communication",
    "media",
    "habit",
    "general reading",
    "design",
    "society",
  ],
  "School of Educational Studies": [
    "habit",
    "learning",
    "general reading",
    "psychology",
    "science",
    "history",
  ],
};

const GENRE_ALIAS_MATCHES: Record<string, string[]> = {
  "ai & data": ["artificial intelligence", "data", "algorithm", "database", "analytics", "linear algebra"],
  algorithms: ["algorithm", "discrete math", "graph", "data structure"],
  sustainability: ["sustainability", "circular", "cradle", "sdg", "waste"],
  "self-improvement": ["habit", "productivity", "atomic", "pragmatic"],
  "business & economics": ["business", "economics", "market", "policy", "finance"],
  "general reading": ["general reading", "habit", "history", "non-fiction", "cradle"],
};

function matchesGenre(book: CandidateCopy, genre: string): boolean {
  const g = genre.toLowerCase();
  const cat = book.category.toLowerCase();
  const text = `${book.title} ${book.description} ${book.category}`.toLowerCase();
  if (cat === g || cat.includes(g) || g.includes(cat)) return true;
  const aliases = GENRE_ALIAS_MATCHES[g];
  if (aliases && aliases.some((kw) => text.includes(kw))) return true;
  return false;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3);
}

interface GeminiPick {
  copyId: string;
  matchPercent: number;
  reason: string;
}

const GEMINI_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
  "gemini-4-neon",
] as const;

async function tryGeminiRecommendations(
  user: AuthUser,
  favoriteGenres: string[],
  pastCategories: string[],
  candidates: CandidateCopy[],
  lang: Lang
): Promise<GeminiPick[] | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim().replace(/^["']|["']$/g, "").trim();
  if (!apiKey) {
    console.warn(
      "[Gemini AI] GEMINI_API_KEY is not configured; falling back to SMART_ENGINE."
    );
    return null;
  }
  if (candidates.length === 0) return null;

  const langLabel = lang === "zh" ? "Simplified Chinese (简体中文)" : "English";
  const catalogJson = candidates.map((b) => ({
    copyId: b.copyId,
    title: b.title,
    author: b.author,
    category: b.category,
    description: b.description.slice(0, 140),
  }));

  const prompt = [
    `You are CampusBookShare's AI book recommender for Universiti Sains Malaysia (USM).`,
    `Analyze the student profile below and pick the top ${Math.min(4, candidates.length)} BEST matching AVAILABLE books ONLY from the provided catalog JSON.`,
    `Student Profile:`,
    `- USM School: ${user.usmSchool || "Not specified"}`,
    `- Major: ${user.major || "Not specified"}`,
    `- Favorite Genres: ${favoriteGenres.length > 0 ? favoriteGenres.join(", ") : "None specified"}`,
    `- Reading Goal / Bio: ${user.readingBio || "Not specified"}`,
    `- Past Borrowed Categories: ${pastCategories.length > 0 ? pastCategories.join(", ") : "None"}`,
    `Catalog:`,
    JSON.stringify(catalogJson),
    `Return ONLY a strict JSON array of objects with schema: [{"copyId": string, "matchPercent": integer (70..98), "reason": string}].`,
    `Each "reason" must be a concise, natural, personalized 1-sentence explanation written in ${langLabel}.`,
  ].join("\n");

  const validIds = new Set(candidates.map((c) => c.copyId));

  for (const model of GEMINI_MODELS) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          signal: AbortSignal.timeout(12000),
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: "application/json",
              temperature: 0.4,
            },
          }),
        }
      );
      if (!res.ok) {
        const errorText = await res
          .text()
          .catch(() => "<unreadable response body>");
        console.error(
          `[Gemini AI] HTTP ${res.status} ${res.statusText} from ${model}:`,
          errorText
        );
        continue;
      }

      const payload = (await res.json()) as {
        candidates?: {
          content?: { parts?: { text?: string; thought?: boolean }[] };
        }[];
      };
      const parts = payload.candidates?.[0]?.content?.parts ?? [];
      const nonThoughtText = parts
        .filter((p) => !p.thought && typeof p.text === "string")
        .map((p) => p.text)
        .join("");
      const rawText = nonThoughtText || parts[0]?.text || "";
      if (!rawText) {
        console.error(
          `[Gemini AI] Empty text payload from ${model}:`,
          JSON.stringify(payload).slice(0, 500)
        );
        continue;
      }

      const cleaned = rawText
        .replace(/^```json\s*/i, "")
        .replace(/```\s*$/, "")
        .trim();
      const parsed = JSON.parse(cleaned) as unknown;
      if (!Array.isArray(parsed)) {
        console.error(
          `[Gemini AI] Response JSON from ${model} was not an array:`,
          cleaned.slice(0, 300)
        );
        continue;
      }

      const seen = new Set<string>();
      const out: GeminiPick[] = [];

      for (const item of parsed) {
        if (!item || typeof item !== "object") continue;
        const rec = item as Record<string, unknown>;
        const copyId = typeof rec.copyId === "string" ? rec.copyId.trim() : "";
        const reason = typeof rec.reason === "string" ? rec.reason.trim() : "";
        const matchRaw = Number(rec.matchPercent);
        if (!copyId || !validIds.has(copyId) || seen.has(copyId) || !reason)
          continue;
        seen.add(copyId);
        out.push({
          copyId,
          matchPercent: Number.isFinite(matchRaw)
            ? Math.max(60, Math.min(98, Math.round(matchRaw)))
            : 85,
          reason,
        });
        if (out.length >= 4) break;
      }

      if (out.length === 0) {
        console.error(
          `[Gemini AI] Parsed JSON from ${model} yielded 0 valid matching copyIds:`,
          cleaned.slice(0, 300)
        );
        continue;
      }

      return out;
    } catch (error) {
      console.error(`[Gemini AI] Request error on ${model}:`, error);
    }
  }

  console.error(
    "[Gemini AI] All Gemini models failed; falling back to SMART_ENGINE."
  );
  return null;
}

function scoreAndExplainLocal(
  user: AuthUser,
  favoriteGenres: string[],
  pastCategories: string[],
  candidates: CandidateCopy[],
  lang: Lang,
  seed: number
): GeminiPick[] {
  const schoolKeywords = user.usmSchool
    ? SCHOOL_KEYWORDS[user.usmSchool] ?? tokenize(user.usmSchool)
    : [];
  const majorTokens = user.major ? tokenize(user.major) : [];
  const bioTokens = user.readingBio ? tokenize(user.readingBio) : [];
  const pastSet = new Set(pastCategories.map((c) => c.toLowerCase()));

  const scored = candidates.map((book, idx) => {
    const haystack = `${book.title} ${book.author} ${book.category} ${book.description}`.toLowerCase();

    // 1) Favorite genre match (+40)
    const matchedGenre = favoriteGenres.find((g) => matchesGenre(book, g)) ?? null;
    const genreScore = matchedGenre ? 40 : 0;

    // 2) USM school & major domain alignment (+35)
    const schoolHit = schoolKeywords.some((kw) => haystack.includes(kw));
    const majorHit = majorTokens.some((tok) => haystack.includes(tok));
    const schoolMajorScore =
      schoolHit && majorHit ? 35 : schoolHit ? 25 : majorHit ? 22 : 0;

    // 3) Reading bio or past loan category match (+15)
    const bioHit = bioTokens.some((tok) => haystack.includes(tok));
    const pastHit = pastSet.has(book.category.toLowerCase());
    const historyBioScore = bioHit && pastHit ? 15 : bioHit ? 11 : pastHit ? 10 : 0;

    // 4) SDG / popularity boost (+10)
    const isSdg =
      haystack.includes("sustainab") ||
      haystack.includes("circular") ||
      haystack.includes("cradle");
    const popBoost = isSdg ? 10 : Math.min(8, book._count.loans * 4 + (book.lastLoanedAt ? 3 : 1));

    const totalRaw = genreScore + schoolMajorScore + historyBioScore + popBoost;
    const matchPercent = Math.max(
      68,
      Math.min(96, 68 + Math.round((Math.min(100, totalRaw) / 100) * 28))
    );

    const localizedCat = translateCategory(book.category, lang);
    const localizedSchool = user.usmSchool
      ? translateUsmSchool(user.usmSchool, lang)
      : null;

    let reason = "";
    if (lang === "zh") {
      if (matchedGenre && localizedSchool && user.major) {
        reason = `契合您${localizedSchool}（${user.major}）专业方向与“${localizedCat}”阅读偏好。`;
      } else if (matchedGenre) {
        reason = `与您偏好的“${localizedCat}”类型高度匹配，且当前在架可立即预约。`;
      } else if (localizedSchool && schoolHit) {
        reason = `适合${localizedSchool}课程参考，帮助巩固核心学科基础。`;
      } else if (bioHit) {
        reason = `与您填写的学习阅读目标相关，推荐作为延伸阅读。`;
      } else if (isSdg) {
        reason = `校内高口碑可持续发展主题读物，助力践行 SDG 12.5 循环阅读。`;
      } else {
        reason = `校园热门“${localizedCat}”在架好书，适合课余拓展阅读。`;
      }
    } else {
      if (matchedGenre && localizedSchool && user.major) {
        reason = `Matches your ${user.major} track at ${localizedSchool} and your ${book.category} interest.`;
      } else if (matchedGenre) {
        reason = `Strong match for your preferred ${book.category} genre and ready to reserve now.`;
      } else if (localizedSchool && schoolHit) {
        reason = `Relevant academic pick for ${localizedSchool} coursework and study reference.`;
      } else if (bioHit) {
        reason = `Aligns directly with the study and reading goals noted in your profile.`;
      } else if (isSdg) {
        reason = `Popular sustainability pick supporting UN SDG 12.5 circular book reuse.`;
      } else {
        reason = `Well-rated ${book.category} copy currently available on campus shelves.`;
      }
    }

    // Subtle deterministic tie-breaker shift when user clicks "Refresh Picks"
    const rotateBias = seed > 0 ? ((idx + seed) % candidates.length) * 0.6 : 0;

    return {
      copyId: book.copyId,
      score: totalRaw,
      sortKey: totalRaw - (seed > 0 && idx === (seed - 1) % candidates.length ? 30 : 0) + rotateBias,
      matchPercent,
      reason,
    };
  });

  scored.sort((a, b) => b.sortKey - a.sortKey);

  // When seed > 0 and there are > 4 candidates, rotate the 4th pick cleanly for fresh variety
  const topCount = Math.min(4, scored.length);
  const picks = scored.slice(0, topCount);
  if (seed > 0 && scored.length > 4) {
    const altIdx = 3 + (seed % (scored.length - 3));
    if (altIdx < scored.length) {
      picks[topCount - 1] = scored[altIdx];
    }
  }

  return picks.map(({ copyId, matchPercent, reason }) => ({
    copyId,
    matchPercent,
    reason,
  }));
}

export async function getRecommendationsForUser(
  user: AuthUser | null,
  lang: Lang,
  seed = 0
): Promise<RecommendationsResponse> {
  const allAvailable = await prisma.bookCopy.findMany({
    where: { status: CopyStatus.AVAILABLE },
    include: {
      _count: { select: { loans: true } },
    },
    orderBy: { copyId: "asc" },
  });

  // Guest or Admin: showcase featured campus picks
  if (!user || user.role !== "STUDENT") {
    const pool = allAvailable;
    const start = seed > 0 && pool.length > 4 ? seed % pool.length : 0;
    const picked: CandidateCopy[] = [];
    for (let i = 0; i < Math.min(4, pool.length); i++) {
      picked.push(pool[(start + i) % pool.length]);
    }

    return {
      mode: "SMART_ENGINE",
      isPersonalized: false,
      needsProfile: false,
      highRiskFiltered: false,
      recommendations: picked.map((b, i) => ({
        id: b.id,
        copyId: b.copyId,
        title: b.title,
        author: b.author,
        category: b.category,
        conditionGrade: b.conditionGrade,
        conditionPhotoUrl: b.conditionPhotoUrl || FALLBACK_BOOK_IMAGE,
        shelfLocation: b.shelfLocation,
        approvedValueSen: b.approvedValueSen,
        payableDepositSen: b.approvedValueSen,
        discountPercent: 0,
        matchPercent: 92 - i * 4,
        reason:
          lang === "zh"
            ? `校园精选“${translateCategory(b.category, "zh")}”可借图书，支持 14 天循环借阅。`
            : `Featured ${b.category} copy available on campus shelves for a 14-day loan.`,
      })),
    };
  }

  const highRiskFiltered = user.creditScore < 60;
  const eligibleCandidates = allAvailable.filter((b) => {
    if (b.ownerId === user.id) return false;
    if (highRiskFiltered && b.approvedValueSen > HIGH_RISK_MAX_BOOK_VALUE_SEN) {
      return false;
    }
    return true;
  });

  const favoriteGenres = parseFavoriteGenres(user.favoriteGenres);
  const needsProfile = !Boolean(
    user.usmSchool || user.major || favoriteGenres.length > 0 || user.readingBio
  );

  if (eligibleCandidates.length === 0) {
    return {
      mode: "SMART_ENGINE",
      isPersonalized: true,
      needsProfile,
      highRiskFiltered,
      recommendations: [],
    };
  }

  const pastLoans = await prisma.loanReservation.findMany({
    where: { borrowerId: user.id },
    select: { bookCopy: { select: { category: true } } },
    take: 20,
  });
  const pastCategories = Array.from(
    new Set(pastLoans.map((l) => l.bookCopy.category))
  );

  let mode: "GEMINI_AI" | "SMART_ENGINE" = "SMART_ENGINE";
  let picks: GeminiPick[] | null = null;

  // Attempt live Gemini AI first when key is configured (skip on explicit refresh fallback? Still works cleanly with timeout)
  picks = await tryGeminiRecommendations(
    user,
    favoriteGenres,
    pastCategories,
    eligibleCandidates,
    lang
  );

  if (picks && picks.length > 0) {
    mode = "GEMINI_AI";
  } else {
    mode = "SMART_ENGINE";
    picks = scoreAndExplainLocal(
      user,
      favoriteGenres,
      pastCategories,
      eligibleCandidates,
      lang,
      seed
    );
  }

  const byCopyId = new Map(eligibleCandidates.map((b) => [b.copyId, b]));
  const recommendations: RecommendedBookItem[] = [];

  for (const p of picks) {
    const book = byCopyId.get(p.copyId);
    if (!book) continue;
    const calc = calculateDiscountedDeposit(book.approvedValueSen, user.creditScore);
    recommendations.push({
      id: book.id,
      copyId: book.copyId,
      title: book.title,
      author: book.author,
      category: book.category,
      conditionGrade: book.conditionGrade,
      conditionPhotoUrl: book.conditionPhotoUrl || FALLBACK_BOOK_IMAGE,
      shelfLocation: book.shelfLocation,
      approvedValueSen: book.approvedValueSen,
      payableDepositSen: calc.amountSen,
      discountPercent: calc.discountPercent,
      matchPercent: p.matchPercent,
      reason: p.reason,
    });
  }

  return {
    mode,
    isPersonalized: true,
    needsProfile,
    highRiskFiltered,
    recommendations,
  };
}
