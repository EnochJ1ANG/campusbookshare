"use client";

import React from "react";
import { Award, ShieldAlert, ShieldCheck, ShieldHalf } from "lucide-react";
import { CREDIT_SCORE_MAX, getCreditTierInfo, type CreditTier } from "@/lib/credit";
import { useI18n } from "@/lib/i18n";

const TIER_STYLES: Record<
  CreditTier,
  {
    wrapper: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  TRUSTED: {
    wrapper: "border-emerald-200 bg-emerald-50 text-emerald-800",
    Icon: Award,
  },
  STANDARD: {
    wrapper: "border-sky-200 bg-sky-50 text-sky-800",
    Icon: ShieldCheck,
  },
  WATCHLIST: {
    wrapper: "border-amber-200 bg-amber-50 text-amber-800",
    Icon: ShieldHalf,
  },
  HIGH_RISK: {
    wrapper: "border-rose-200 bg-rose-50 text-rose-800",
    Icon: ShieldAlert,
  },
};

export function CreditTierBadge({
  score,
  showScore = false,
  showDiscount = false,
  className = "",
}: {
  score: number;
  showScore?: boolean;
  showDiscount?: boolean;
  className?: string;
}) {
  const { t, tCreditTier } = useI18n();
  const info = getCreditTierInfo(score);
  const { wrapper, Icon } = TIER_STYLES[info.tier];

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold leading-tight whitespace-nowrap ${wrapper} ${className}`}
    >
      <Icon className="h-3 w-3 shrink-0" />
      <span>{tCreditTier(info.tier)}</span>
      {showScore && (
        <span className="font-mono text-[10px] opacity-85">
          {Math.round(score)}/{CREDIT_SCORE_MAX}
        </span>
      )}
      {showDiscount && (
        <span className="font-mono text-[10px] opacity-90">
          {info.discountPercent > 0
            ? t("credit.tierDiscountShort", { p: info.discountPercent })
            : "0%"}
        </span>
      )}
    </span>
  );
}
