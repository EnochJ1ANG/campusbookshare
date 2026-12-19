"use client";

import Link from "next/link";
import { Leaf, Recycle, PiggyBank, Repeat } from "lucide-react";
import type { DashboardAnalytics } from "@/lib/analytics";
import { formatRM } from "@/lib/format";
import { useI18n } from "@/lib/i18n";

function buildDonutSegments(byStatus: DashboardAnalytics["byStatus"], total: number) {
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return byStatus.map((item) => {
    const fraction = total > 0 ? item.count / total : 0;
    const dash = fraction * circumference;
    const segment = {
      ...item,
      strokeDasharray: `${dash} ${circumference - dash}`,
      strokeDashoffset: -offset,
    };
    offset += dash;
    return segment;
  });
}

export function SdgImpactPanel({
  analytics,
  compact = false,
}: {
  analytics: DashboardAnalytics;
  compact?: boolean;
}) {
  const { t, tStatus, tCategory } = useI18n();
  const maxCategoryCount = Math.max(
    1,
    ...analytics.byCategory.map((c) => c.count)
  );
  const donutSegments = buildDonutSegments(
    analytics.byStatus,
    analytics.totalCopies
  );

  return (
    <section className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/90 via-white to-teal-50/60 p-5 shadow-xs space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
            <Leaf className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {t("sdg.title")}
            </h3>
            <p className="text-xs text-slate-600">{t("sdg.subtitle")}</p>
          </div>
        </div>
        {compact && (
          <Link
            href="/catalogue"
            className="text-xs font-semibold text-emerald-700 hover:underline"
          >
            {t("sdg.exploreLink")}
          </Link>
        )}
      </div>

      {/* 3 Core SDG 12 Metrics */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-emerald-100 bg-white p-4">
          <div className="flex items-center justify-between text-emerald-700">
            <span className="text-[11px] font-semibold uppercase tracking-wide">
              {t("sdg.reuses")}
            </span>
            <Repeat className="h-4 w-4" />
          </div>
          <p className="mt-1.5 text-3xl font-bold tabular-nums text-emerald-900">
            {analytics.completedReuses}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {t("sdg.reusesSub", { n: analytics.totalCirculations })}
          </p>
        </div>

        <div className="rounded-xl border border-teal-100 bg-white p-4">
          <div className="flex items-center justify-between text-teal-700">
            <span className="text-[11px] font-semibold uppercase tracking-wide">
              {t("sdg.costSaved")}
            </span>
            <PiggyBank className="h-4 w-4" />
          </div>
          <p className="mt-1.5 text-3xl font-bold tabular-nums text-teal-900">
            {formatRM(analytics.estimatedStudentCostSavedSen)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {t("sdg.costSavedSub")}
          </p>
        </div>

        <div className="rounded-xl border border-emerald-100 bg-white p-4">
          <div className="flex items-center justify-between text-emerald-700">
            <span className="text-[11px] font-semibold uppercase tracking-wide">
              {t("sdg.paperSaved")}
            </span>
            <Recycle className="h-4 w-4" />
          </div>
          <p className="mt-1.5 text-3xl font-bold tabular-nums text-emerald-900">
            {analytics.estimatedPaperWastePreventedKg.toFixed(1)} kg
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {t("sdg.paperSavedSub")}
          </p>
        </div>
      </div>

      {/* Charts */}
      {!compact && (
        <div className="grid gap-5 lg:grid-cols-2">
          {/* Category Bar Breakdown */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-600">
              {t("sdg.byCategory")} ({analytics.totalCopies})
            </h4>
            <div className="space-y-2.5">
              {analytics.byCategory.map((item) => (
                <div key={item.category} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-medium text-slate-700">
                      {tCategory(item.category)}
                    </span>
                    <span className="shrink-0 font-mono text-[11px] text-slate-500">
                      {item.count} ({item.percentage}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500"
                      style={{
                        width: `${Math.max(6, Math.round((item.count / maxCategoryCount) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Copy Status Donut Chart */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-600">
              {t("sdg.byStatus")}
            </h4>
            <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row sm:items-center">
              <div className="relative h-36 w-36 shrink-0">
                <svg
                  viewBox="0 0 140 140"
                  className="h-full w-full -rotate-90"
                  role="img"
                  aria-label={t("sdg.byStatus")}
                >
                  <circle
                    cx="70"
                    cy="70"
                    r="56"
                    fill="none"
                    stroke="#f1f5f9"
                    strokeWidth="20"
                  />
                  {donutSegments.map((seg) => (
                    <circle
                      key={seg.status}
                      cx="70"
                      cy="70"
                      r="56"
                      fill="none"
                      stroke={seg.hex}
                      strokeWidth="20"
                      strokeDasharray={seg.strokeDasharray}
                      strokeDashoffset={seg.strokeDashoffset}
                    />
                  ))}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-2xl font-bold tabular-nums text-slate-900">
                    {analytics.totalCopies}
                  </span>
                  <span className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
                    {t("common.copies")}
                  </span>
                </div>
              </div>

              <div className="grid flex-1 grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                {analytics.byStatus.map((item) => (
                  <div
                    key={item.status}
                    className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5"
                  >
                    <span className="flex items-center gap-1.5 truncate text-slate-700">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: item.hex }}
                      />
                      <span className="truncate">{tStatus(item.status)}</span>
                    </span>
                    <span className="shrink-0 font-mono font-semibold text-slate-900">
                      {item.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
