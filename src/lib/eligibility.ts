import { LoanStatus, type Prisma, type Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { formatDate, formatRM } from "@/lib/format";
import {
  getCreditTierInfo,
  HIGH_RISK_MAX_BOOK_VALUE_SEN,
  type CreditTierInfo,
} from "@/lib/credit";

export const MAX_BORROW_SLOTS = 2;

export type EligibilityReasonCode =
  | "NOT_STUDENT"
  | "CAMPUS_UNVERIFIED"
  | "SLOTS_FULL"
  | "OVERDUE_LOAN"
  | "TEMPORARY_RESTRICTION"
  | "RESTRICTED_LIST"
  | "HIGH_RISK_VALUE_LIMIT";

export interface EligibilityReason {
  code: EligibilityReasonCode;
  message: string;
}

export interface ActiveLoanSummary {
  id: string;
  status: LoanStatus;
  copyId: string;
  bookTitle: string;
  pickupDeadline: Date;
  dueDate: Date | null;
}

export interface BorrowingEligibilityResult {
  eligible: boolean;
  role: Role;
  isCampusVerified: boolean;
  creditScore: number;
  creditTier: CreditTierInfo;
  occupiedSlots: number;
  maxSlots: number;
  remainingSlots: number;
  overdueCount: number;
  noShowCount60d: number;
  restrictedUntil: Date | null;
  isRestrictedList: boolean;
  restrictionReason: string | null;
  isTemporarilyRestricted: boolean;
  isRestricted: boolean;
  activeLoans: ActiveLoanSummary[];
  reasons: EligibilityReason[];
}

/**
 * Reusable backend eligibility engine (Module 1).
 * Calculates occupied slots across RESERVED, ON_LOAN, and OVERDUE loans (max 2)
 * and evaluates overdue, temporary restriction, and non-public restricted list rules.
 */
export async function checkBorrowingEligibility(
  userId: string,
  bookCopy?: { approvedValueSen: number; copyId?: string } | null,
  tx?: Prisma.TransactionClient
): Promise<BorrowingEligibilityResult | null> {
  const client = tx ?? prisma;
  const user = await client.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      role: true,
      isCampusVerified: true,
      creditScore: true,
      noShowCount60d: true,
      restrictedUntil: true,
      isRestrictedList: true,
      restrictionReason: true,
      loans: {
        where: {
          status: {
            in: [LoanStatus.RESERVED, LoanStatus.ON_LOAN, LoanStatus.OVERDUE],
          },
        },
        orderBy: { reservedAt: "desc" },
        select: {
          id: true,
          status: true,
          pickupDeadline: true,
          dueDate: true,
          bookCopy: {
            select: {
              copyId: true,
              title: true,
            },
          },
        },
      },
    },
  });

  if (!user) return null;

  const now = new Date();
  const occupiedSlots = user.loans.length;
  const remainingSlots = Math.max(0, MAX_BORROW_SLOTS - occupiedSlots);
  const overdueLoans = user.loans.filter((l) => l.status === LoanStatus.OVERDUE);
  const overdueCount = overdueLoans.length;
  const isTemporarilyRestricted = Boolean(
    user.restrictedUntil && user.restrictedUntil.getTime() > now.getTime()
  );
  const isRestrictedList = user.isRestrictedList;
  const isRestricted = isTemporarilyRestricted || isRestrictedList;
  const creditTier = getCreditTierInfo(user.creditScore);

  const reasons: EligibilityReason[] = [];

  if (user.role !== "STUDENT") {
    reasons.push({
      code: "NOT_STUDENT",
      message:
        "Administrator accounts manage inventory and cannot reserve books as borrowers.",
    });
  }

  if (user.role === "STUDENT" && !user.isCampusVerified) {
    reasons.push({
      code: "CAMPUS_UNVERIFIED",
      message:
        "USM campus email verification is required before reserving books. Complete the 6-digit OTP verification on your Account page.",
    });
  }

  if (occupiedSlots >= MAX_BORROW_SLOTS) {
    reasons.push({
      code: "SLOTS_FULL",
      message: `Borrowing limit reached (${occupiedSlots} / ${MAX_BORROW_SLOTS} active slots occupied across reserved, on-loan, and overdue items).`,
    });
  }

  if (overdueCount > 0) {
    const overdueIds = overdueLoans.map((l) => l.bookCopy.copyId).join(", ");
    reasons.push({
      code: "OVERDUE_LOAN",
      message: `You have ${overdueCount} overdue loan(s) (${overdueIds}). Return overdue books before making new reservations.`,
    });
  }

  if (isTemporarilyRestricted && user.restrictedUntil) {
    reasons.push({
      code: "TEMPORARY_RESTRICTION",
      message: `Borrowing is temporarily restricted until ${formatDate(user.restrictedUntil)}${user.restrictionReason ? ` (${user.restrictionReason})` : ""}.`,
    });
  }

  if (isRestrictedList) {
    reasons.push({
      code: "RESTRICTED_LIST",
      message: `Your account is currently on the restricted borrowing list${user.restrictionReason ? `: ${user.restrictionReason}` : ""}. You may submit an appeal for admin review.`,
    });
  }

  if (
    bookCopy &&
    creditTier.highValueBlocked &&
    bookCopy.approvedValueSen > HIGH_RISK_MAX_BOOK_VALUE_SEN
  ) {
    reasons.push({
      code: "HIGH_RISK_VALUE_LIMIT",
      message: `High Risk credit tier (score ${user.creditScore}/150, below 60) cannot reserve books with approved replacement value above ${formatRM(HIGH_RISK_MAX_BOOK_VALUE_SEN)}. This copy is valued at ${formatRM(bookCopy.approvedValueSen)}.`,
    });
  }

  return {
    eligible: reasons.length === 0,
    role: user.role,
    isCampusVerified: user.isCampusVerified,
    creditScore: user.creditScore,
    creditTier,
    occupiedSlots,
    maxSlots: MAX_BORROW_SLOTS,
    remainingSlots,
    overdueCount,
    noShowCount60d: user.noShowCount60d,
    restrictedUntil: user.restrictedUntil,
    isRestrictedList,
    restrictionReason: user.restrictionReason,
    isTemporarilyRestricted,
    isRestricted,
    activeLoans: user.loans.map((l) => ({
      id: l.id,
      status: l.status,
      copyId: l.bookCopy.copyId,
      bookTitle: l.bookCopy.title,
      pickupDeadline: l.pickupDeadline,
      dueDate: l.dueDate,
    })),
    reasons,
  };
}
