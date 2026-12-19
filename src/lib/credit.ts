/**
 * Pure, client-safe helper for:
 *  1. Retail-Price-Capped Condition-Based Valuation
 *  2. Borrower Credit Score & Tiered Deposit Discount Engine
 *
 * IMPORTANT: Never import `@/lib/prisma` in this file so it stays safe for Client Components.
 */

export const CREDIT_SCORE_MIN = 0;
export const CREDIT_SCORE_MAX = 150;
export const CREDIT_SCORE_DEFAULT = 100;
export const HIGH_RISK_MAX_BOOK_VALUE_SEN = 10000; // RM 100.00

export const CONDITION_GRADES = ["LIKE_NEW", "GOOD", "FAIR"] as const;
export type ConditionGradeValue = (typeof CONDITION_GRADES)[number];

export const CONDITION_DEPRECIATION_RATE: Record<ConditionGradeValue, number> = {
  LIKE_NEW: 0.75,
  GOOD: 0.55,
  FAIR: 0.35,
};

export const CREDIT_DELTA = {
  CLEAN_ON_TIME_RETURN: 10,
  BOOK_APPROVED: 15,
  NOSHOW_EXPIRY: -15,
  OVERDUE_RETURN: -20,
  ESCALATION_14D: -20,
  DAMAGE_DISPUTE: -30,
} as const;

export type CreditTier = "TRUSTED" | "STANDARD" | "WATCHLIST" | "HIGH_RISK";

export interface CreditTierInfo {
  tier: CreditTier;
  discountPercent: 0 | 20 | 40;
  payablePercent: 60 | 80 | 100;
  highValueBlocked: boolean;
}

export function clampCreditScore(score: number): number {
  if (!Number.isFinite(score)) return CREDIT_SCORE_DEFAULT;
  return Math.max(CREDIT_SCORE_MIN, Math.min(CREDIT_SCORE_MAX, Math.round(score)));
}

export function getCreditTierInfo(creditScore: number): CreditTierInfo {
  const score = clampCreditScore(creditScore);
  if (score >= 120) {
    return {
      tier: "TRUSTED",
      discountPercent: 40,
      payablePercent: 60,
      highValueBlocked: false,
    };
  }
  if (score >= 90) {
    return {
      tier: "STANDARD",
      discountPercent: 20,
      payablePercent: 80,
      highValueBlocked: false,
    };
  }
  if (score >= 60) {
    return {
      tier: "WATCHLIST",
      discountPercent: 0,
      payablePercent: 100,
      highValueBlocked: false,
    };
  }
  return {
    tier: "HIGH_RISK",
    discountPercent: 0,
    payablePercent: 100,
    highValueBlocked: true,
  };
}

export interface DiscountedDepositCalculation {
  baseValueSen: number;
  discountPercent: 0 | 20 | 40;
  amountSen: number;
  savingsSen: number;
  tier: CreditTierInfo;
}

export function calculateDiscountedDeposit(
  baseValueSen: number,
  creditScore: number
): DiscountedDepositCalculation {
  const safeBase = Math.max(0, Math.round(baseValueSen));
  const tier = getCreditTierInfo(creditScore);
  const amountSen = Math.round((safeBase * (100 - tier.discountPercent)) / 100);
  return {
    baseValueSen: safeBase,
    discountPercent: tier.discountPercent,
    amountSen,
    savingsSen: safeBase - amountSen,
    tier,
  };
}

export function calculateSuggestedValueSen(
  originalRetailPriceSen: number,
  conditionGrade: ConditionGradeValue
): number {
  if (!Number.isFinite(originalRetailPriceSen) || originalRetailPriceSen <= 0) {
    return 0;
  }
  const retailSen = Math.round(originalRetailPriceSen);
  const rate = CONDITION_DEPRECIATION_RATE[conditionGrade];
  const raw = Math.round(retailSen * rate);
  if (retailSen < 100) return raw;
  return Math.min(retailSen, Math.max(100, raw));
}
