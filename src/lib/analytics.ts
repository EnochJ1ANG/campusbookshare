import { prisma } from "@/lib/prisma";
import { isBookIdleCandidate } from "@/lib/constraints";

export interface CategoryBreakdownItem {
  category: string;
  count: number;
  percentage: number;
}

export interface StatusBreakdownItem {
  status: string;
  label: string;
  count: number;
  percentage: number;
  hex: string;
}

export interface DashboardAnalytics {
  totalCopies: number;
  totalActiveCopies: number;
  availableCopies: number;
  currentlyOnLoan: number;
  overdueAndEscalatedCount: number;
  pendingInspections: number;
  idleCopies90d: number;
  activeSimulatedDepositsSen: number;
  pendingRefundsCount: number;
  pendingRefundsSen: number;
  openAppealsCount: number;
  // UN SDG 12 Target 12.5 metrics
  completedReuses: number;
  totalCirculations: number;
  estimatedStudentCostSavedSen: number;
  estimatedPaperWastePreventedKg: number;
  // Chart datasets
  byCategory: CategoryBreakdownItem[];
  byStatus: StatusBreakdownItem[];
}

const STATUS_META: Record<string, { label: string; hex: string }> = {
  AVAILABLE: { label: "Available", hex: "#10b981" },
  ON_LOAN: { label: "On Loan", hex: "#14b8a6" },
  RESERVED: { label: "Reserved", hex: "#0ea5e9" },
  PENDING_INSPECTION: { label: "Pending Inspection", hex: "#f59e0b" },
  OVERDUE: { label: "Overdue", hex: "#f43f5e" },
  UNDER_REVIEW: { label: "Under Review", hex: "#f97316" },
  WITHDRAWN: { label: "Withdrawn", hex: "#94a3b8" },
};

const PAPER_KG_PER_REUSED_TEXTBOOK = 0.5;

export async function getDashboardAnalytics(): Promise<DashboardAnalytics> {
  const [books, loans, deposits, openAppealsCount] = await Promise.all([
    prisma.bookCopy.findMany({
      select: {
        id: true,
        category: true,
        status: true,
        approvedValueSen: true,
        lastLoanedAt: true,
        createdAt: true,
        ownerConsentAction: true,
        ownerConsentAt: true,
      },
    }),
    prisma.loanReservation.findMany({
      select: {
        id: true,
        status: true,
        bookCopy: { select: { approvedValueSen: true } },
      },
    }),
    prisma.deposit.findMany({
      select: {
        amountSen: true,
        status: true,
      },
    }),
    prisma.appeal.count({ where: { status: "PENDING" } }),
  ]);

  const totalCopies = books.length;
  const totalActiveCopies = books.filter((b) => b.status !== "WITHDRAWN").length;
  const availableCopies = books.filter((b) => b.status === "AVAILABLE").length;
  const currentlyOnLoan = loans.filter((l) => l.status === "ON_LOAN").length;
  const overdueAndEscalatedCount = loans.filter(
    (l) => l.status === "OVERDUE" || l.status === "ESCALATED"
  ).length;
  const pendingInspections = books.filter(
    (b) => b.status === "PENDING_INSPECTION"
  ).length;
  const idleCopies90d = books.filter((b) => isBookIdleCandidate(b)).length;

  const activeSimulatedDepositsSen = deposits
    .filter((d) => d.status === "CONFIRMED" || d.status === "REFUND_PENDING")
    .reduce((sum, d) => sum + d.amountSen, 0);

  const pendingRefunds = deposits.filter((d) => d.status === "REFUND_PENDING");
  const pendingRefundsCount = pendingRefunds.length;
  const pendingRefundsSen = pendingRefunds.reduce((sum, d) => sum + d.amountSen, 0);

  // SDG 12 Target 12.5 metrics
  const returnedLoans = loans.filter((l) => l.status === "RETURNED");
  const completedReuses = returnedLoans.length;
  const totalCirculations = loans.filter(
    (l) =>
      l.status === "RETURNED" ||
      l.status === "ON_LOAN" ||
      l.status === "OVERDUE" ||
      l.status === "ESCALATED"
  ).length;
  const estimatedStudentCostSavedSen = returnedLoans.reduce(
    (sum, l) => sum + l.bookCopy.approvedValueSen,
    0
  );
  const estimatedPaperWastePreventedKg = Number(
    (completedReuses * PAPER_KG_PER_REUSED_TEXTBOOK).toFixed(1)
  );

  // Category breakdown
  const catMap = new Map<string, number>();
  for (const b of books) {
    catMap.set(b.category, (catMap.get(b.category) ?? 0) + 1);
  }
  const byCategory: CategoryBreakdownItem[] = Array.from(catMap.entries())
    .map(([category, count]) => ({
      category,
      count,
      percentage: totalCopies > 0 ? Math.round((count / totalCopies) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category));

  // Status breakdown
  const statusMap = new Map<string, number>();
  for (const b of books) {
    statusMap.set(b.status, (statusMap.get(b.status) ?? 0) + 1);
  }
  const byStatus: StatusBreakdownItem[] = Object.keys(STATUS_META)
    .map((status) => {
      const count = statusMap.get(status) ?? 0;
      const meta = STATUS_META[status];
      return {
        status,
        label: meta.label,
        count,
        percentage: totalCopies > 0 ? Math.round((count / totalCopies) * 100) : 0,
        hex: meta.hex,
      };
    })
    .filter((row) => row.count > 0);

  return {
    totalCopies,
    totalActiveCopies,
    availableCopies,
    currentlyOnLoan,
    overdueAndEscalatedCount,
    pendingInspections,
    idleCopies90d,
    activeSimulatedDepositsSen,
    pendingRefundsCount,
    pendingRefundsSen,
    openAppealsCount,
    completedReuses,
    totalCirculations,
    estimatedStudentCostSavedSen,
    estimatedPaperWastePreventedKg,
    byCategory,
    byStatus,
  };
}
