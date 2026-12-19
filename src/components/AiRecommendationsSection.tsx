"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Cpu,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { BookCoverImage } from "@/components/BookCoverImage";
import { formatRM } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import type {
  RecommendedBookItem,
  RecommendationsResponse,
} from "@/lib/ai-recommender";

export function AiRecommendationsSection({
  isLoggedInStudent,
  isGuest,
}: {
  isLoggedInStudent: boolean;
  isGuest: boolean;
}) {
  const { lang, t, tCategory } = useI18n();
  const [seed, setSeed] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadedLang, setLoadedLang] = useState<string | null>(null);
  const [data, setData] = useState<RecommendationsResponse | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/recommendations?lang=${lang}&seed=${seed}`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: RecommendationsResponse | null) => {
        if (active && json) {
          setData(json);
          setLoadedLang(lang);
        }
      })
      .catch(() => {
        // Keep previous state cleanly on transient error
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [lang, seed]);

  const items: RecommendedBookItem[] = data?.recommendations ?? [];
  const mode = data?.mode ?? "SMART_ENGINE";
  const isSwitchingLang = loadedLang !== lang;
  const showSkeleton = loading || isSwitchingLang;

  return (
    <section className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
              <Sparkles className="h-4 w-4" />
            </span>
            <h3 className="text-base font-bold text-slate-900">
              {t("ai.sectionTitle")}
            </h3>
            {showSkeleton ? (
              <span className="h-5 w-28 animate-pulse rounded-full bg-slate-200" />
            ) : (
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
                  mode === "GEMINI_AI"
                    ? "border-purple-200 bg-purple-50 text-purple-800"
                    : "border-teal-200 bg-teal-50 text-teal-800"
                }`}
              >
                {mode === "GEMINI_AI" ? (
                  <Sparkles className="h-3 w-3" />
                ) : (
                  <Cpu className="h-3 w-3" />
                )}
                {mode === "GEMINI_AI" ? t("ai.modeGemini") : t("ai.modeSmart")}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500">
            {isLoggedInStudent ? t("ai.sectionSubtitle") : t("ai.guestSubtitle")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => setSeed((s) => s + 1)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            {loading ? t("ai.refreshing") : t("ai.refreshBtn")}
          </button>
          {isLoggedInStudent && (
            <Link
              href="/account"
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {t("ai.editPrefs")}
            </Link>
          )}
        </div>
      </div>

      {/* Prompt for students who haven't completed academic profile yet */}
      {isLoggedInStudent && data?.needsProfile && (
        <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs text-amber-900">
            <p className="font-bold">{t("ai.completeProfileTitle")}</p>
            <p className="mt-0.5">{t("ai.completeProfileDesc")}</p>
          </div>
          <Link
            href="/account"
            className="inline-flex shrink-0 items-center rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
          >
            {t("ai.completeProfileBtn")}
          </Link>
        </div>
      )}

      {/* High-Risk filter note */}
      {isLoggedInStudent && data?.highRiskFiltered && (
        <div className="rounded-xl border border-rose-200 bg-rose-50/70 px-4 py-2.5 text-[11px] font-medium text-rose-800">
          {t("ai.highRiskFilterNote")}
        </div>
      )}

      {/* Guest Sign-in Prompt */}
      {isGuest && (
        <div className="flex flex-col gap-3 rounded-xl border border-teal-200 bg-teal-50/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs text-teal-900">
            <p className="font-bold">{t("ai.guestPromptTitle")}</p>
            <p className="mt-0.5">{t("ai.guestPromptDesc")}</p>
          </div>
          <Link
            href="/login"
            className="inline-flex shrink-0 items-center rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            {t("home.signInBtn")}
          </Link>
        </div>
      )}

      {/* Recommendation Cards Grid */}
      {showSkeleton ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-52 animate-pulse rounded-xl border border-slate-200 bg-slate-100"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-6 py-8 text-center text-xs text-slate-500">
          {t("ai.noEligible")}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col rounded-xl border border-slate-200 bg-slate-50/40 p-3.5 transition hover:border-emerald-300 hover:bg-white hover:shadow-xs"
            >
              <div className="flex gap-3">
                <BookCoverImage
                  src={item.conditionPhotoUrl}
                  alt={item.title}
                  className="h-20 w-14 shrink-0 rounded-md border border-slate-200 object-cover"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="font-mono text-[10px] font-bold text-emerald-700">
                      {item.copyId}
                    </span>
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 whitespace-nowrap">
                      {t("ai.matchBadge", { n: item.matchPercent })}
                    </span>
                  </div>
                  <h4 className="line-clamp-2 text-xs font-bold leading-snug text-slate-900">
                    {item.title}
                  </h4>
                  <p className="truncate text-[11px] text-slate-500">
                    {item.author}
                  </p>
                </div>
              </div>

              <p className="mt-2.5 flex-1 rounded-lg border border-emerald-100 bg-emerald-50/50 px-2.5 py-2 text-[11px] leading-relaxed text-slate-700">
                {item.reason}
              </p>

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                <div className="text-[11px]">
                  <p className="text-[10px] text-slate-400">
                    {tCategory(item.category)}
                  </p>
                  <p className="font-bold tabular-nums text-slate-900">
                    {formatRM(item.payableDepositSen)}
                    {item.discountPercent > 0 && (
                      <span className="ml-1 rounded bg-emerald-50 px-1 py-0.5 text-[10px] font-semibold text-emerald-700">
                        -{item.discountPercent}%
                      </span>
                    )}
                  </p>
                </div>
                <Link
                  href={`/catalogue/${item.id}`}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-emerald-700"
                >
                  {t("ai.viewReserve")}
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
