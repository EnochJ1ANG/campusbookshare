"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";

const STATUS_KEYS = [
  "ALL",
  "AVAILABLE",
  "RESERVED",
  "ON_LOAN",
  "OVERDUE",
  "PENDING_INSPECTION",
  "UNDER_REVIEW",
  "WITHDRAWN",
];

export function CatalogueFilters({
  initialQ,
  initialCategory,
  initialStatus,
  categories,
}: {
  initialQ: string;
  initialCategory: string;
  initialStatus: string;
  categories: string[];
}) {
  const router = useRouter();
  const { t, tStatus, tCategory } = useI18n();
  const [q, setQ] = useState(initialQ);
  const [category, setCategory] = useState(initialCategory);
  const [status, setStatus] = useState(initialStatus);

  function applyFilters(nextQ: string, nextCategory: string, nextStatus: string) {
    const params = new URLSearchParams();
    if (nextQ.trim()) params.set("q", nextQ.trim());
    if (nextCategory && nextCategory !== "ALL") params.set("category", nextCategory);
    if (nextStatus && nextStatus !== "ALL") params.set("status", nextStatus);
    const qs = params.toString();
    router.push(qs ? `/catalogue?${qs}` : "/catalogue");
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    applyFilters(q, category, status);
  }

  function handleClear() {
    setQ("");
    setCategory("ALL");
    setStatus("ALL");
    router.push("/catalogue");
  }

  const hasFilters = Boolean(q || category !== "ALL" || status !== "ALL");

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
    >
      <div className="grid gap-3 md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("cat.searchPlaceholder")}
            aria-label={t("common.search")}
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>

        <div className="md:col-span-3">
          <select
            value={category}
            onChange={(e) => {
              const val = e.target.value;
              setCategory(val);
              applyFilters(q, val, status);
            }}
            aria-label={t("common.category")}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          >
            <option value="ALL">{t("common.allCategories")}</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {tCategory(cat)}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            value={status}
            onChange={(e) => {
              const val = e.target.value;
              setStatus(val);
              applyFilters(q, category, val);
            }}
            aria-label={t("common.status")}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          >
            {STATUS_KEYS.map((val) => (
              <option key={val} value={val}>
                {val === "ALL" ? t("common.allStatuses") : tStatus(val)}
              </option>
            ))}
          </select>
        </div>

        <div className="flex gap-2 md:col-span-2">
          <button
            type="submit"
            className="flex-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
          >
            {t("common.search")}
          </button>
          {hasFilters && (
            <button
              type="button"
              onClick={handleClear}
              title={t("common.clearFilters")}
              className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-slate-600 hover:bg-slate-50"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
