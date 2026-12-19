"use client";

import { Search } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export function QuickSearchBar() {
  const { t } = useI18n();

  return (
    <form action="/catalogue" method="GET" className="mt-5 flex max-w-xl gap-2">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-emerald-100" />
        <input
          type="search"
          name="q"
          placeholder={t("home.quickSearchPlaceholder")}
          aria-label={t("home.quickSearchPlaceholder")}
          className="w-full rounded-lg border border-white/25 bg-white/15 py-2 pr-3 pl-9 text-sm text-white placeholder:text-emerald-100/80 focus:border-white focus:bg-white/20 focus:outline-none"
        />
      </div>
      <button
        type="submit"
        className="rounded-lg bg-white px-4 py-2 text-xs font-semibold text-emerald-800 shadow-sm transition hover:bg-emerald-50"
      >
        {t("common.search")}
      </button>
    </form>
  );
}
