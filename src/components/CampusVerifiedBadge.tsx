"use client";

import React from "react";
import { ShieldAlert, ShieldCheck } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export function CampusVerifiedBadge({
  verified,
  compact = false,
  className = "",
}: {
  verified: boolean;
  compact?: boolean;
  className?: string;
}) {
  const { t } = useI18n();

  if (verified) {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 font-semibold text-emerald-800 whitespace-nowrap ${
          compact ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-0.5 text-[11px]"
        } ${className}`}
      >
        <ShieldCheck className={compact ? "h-2.5 w-2.5 shrink-0" : "h-3 w-3 shrink-0"} />
        <span>{t("campus.verifiedBadge")}</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 font-semibold text-amber-800 whitespace-nowrap ${
        compact ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-0.5 text-[11px]"
      } ${className}`}
    >
      <ShieldAlert className={compact ? "h-2.5 w-2.5 shrink-0" : "h-3 w-3 shrink-0"} />
      <span>{t("campus.unverifiedBadge")}</span>
    </span>
  );
}
