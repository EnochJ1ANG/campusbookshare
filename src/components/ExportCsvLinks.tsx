"use client";

import { Download } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export function ExportCsvLinks() {
  const { lang, t } = useI18n();

  return (
    <div className="flex flex-wrap gap-2">
      <a
        href={`/api/admin/reports/export?type=circulation&lang=${lang}`}
        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
      >
        <Download className="h-3.5 w-3.5" />
        {t("adm.exportCirc")}
      </a>
      <a
        href={`/api/admin/reports/export?type=deposits&lang=${lang}`}
        className="inline-flex items-center gap-1.5 rounded-lg border border-teal-300 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-100"
      >
        <Download className="h-3.5 w-3.5" />
        {t("adm.exportDep")}
      </a>
    </div>
  );
}
