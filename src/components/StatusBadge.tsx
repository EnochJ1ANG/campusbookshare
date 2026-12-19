"use client";

import type {
  AppealStatus,
  CopyStatus,
  DepositStatus,
  LoanStatus,
} from "@prisma/client";
import { useI18n } from "@/lib/i18n";

type AnyStatus = CopyStatus | LoanStatus | DepositStatus | AppealStatus | string;

interface BadgeStyle {
  classes: string;
  dot: string;
}

const BADGE_STYLE_MAP: Record<string, BadgeStyle> = {
  // BookCopy statuses
  PENDING_INSPECTION: {
    classes: "bg-amber-50 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
  },
  AVAILABLE: {
    classes: "bg-emerald-50 text-emerald-800 border-emerald-200",
    dot: "bg-emerald-500",
  },
  RESERVED: {
    classes: "bg-sky-50 text-sky-800 border-sky-200",
    dot: "bg-sky-500",
  },
  ON_LOAN: {
    classes: "bg-teal-50 text-teal-800 border-teal-200",
    dot: "bg-teal-500",
  },
  OVERDUE: {
    classes: "bg-rose-50 text-rose-800 border-rose-200",
    dot: "bg-rose-500",
  },
  UNDER_REVIEW: {
    classes: "bg-orange-50 text-orange-800 border-orange-200",
    dot: "bg-orange-500",
  },
  WITHDRAWN: {
    classes: "bg-slate-100 text-slate-600 border-slate-200",
    dot: "bg-slate-400",
  },
  // Loan statuses
  EXPIRED: {
    classes: "bg-slate-100 text-slate-700 border-slate-200",
    dot: "bg-slate-500",
  },
  RETURNED: {
    classes: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dot: "bg-emerald-500",
  },
  ESCALATED: {
    classes: "bg-red-100 text-red-900 border-red-300",
    dot: "bg-red-600",
  },
  // Deposit statuses
  REQUIRED: {
    classes: "bg-amber-50 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
  },
  CONFIRMED: {
    classes: "bg-teal-50 text-teal-800 border-teal-200",
    dot: "bg-teal-500",
  },
  REFUND_PENDING: {
    classes: "bg-orange-50 text-orange-800 border-orange-200",
    dot: "bg-orange-500",
  },
  REFUNDED: {
    classes: "bg-emerald-50 text-emerald-800 border-emerald-200",
    dot: "bg-emerald-500",
  },
  DISPUTED_SETTLED: {
    classes: "bg-purple-50 text-purple-800 border-purple-200",
    dot: "bg-purple-500",
  },
  // Appeal statuses
  PENDING: {
    classes: "bg-amber-50 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
  },
  APPROVED: {
    classes: "bg-emerald-50 text-emerald-800 border-emerald-200",
    dot: "bg-emerald-500",
  },
  REJECTED: {
    classes: "bg-rose-50 text-rose-800 border-rose-200",
    dot: "bg-rose-500",
  },
};

export function StatusBadge({ status }: { status: AnyStatus }) {
  const { tStatus } = useI18n();
  const style = BADGE_STYLE_MAP[status] ?? {
    classes: "bg-slate-100 text-slate-700 border-slate-200",
    dot: "bg-slate-400",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium ${style.classes}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
      {tStatus(status)}
    </span>
  );
}
