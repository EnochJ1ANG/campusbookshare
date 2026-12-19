import { z } from "zod";
import { daysBetween } from "@/lib/format";

export const MAX_LENGTH_CM = 30;
export const MAX_WIDTH_CM = 25;
export const MAX_THICKNESS_CM = 8;

export const PICKUP_OPERATING_DAYS = 2;
export const LOAN_DURATION_DAYS = 14;
export const IDLE_STOCK_DAYS = 90;
export const IDLE_NOTICE_DAYS = 14;
export const NO_SHOW_WINDOW_DAYS = 60;
export const RESTRICTION_DAYS_FOR_NOSHOW = 7;
export const CAMPUS_EMAIL_DOMAIN = "@student.usm.my";
export const CAMPUS_OTP_TTL_MINUTES = 10;

export function isStudentUsmEmail(email: string): boolean {
  return email.trim().toLowerCase().endsWith(CAMPUS_EMAIL_DOMAIN);
}

export const FALLBACK_BOOK_IMAGE = "/images/book-placeholder.svg";
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_UPLOAD_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export const BOOK_CATEGORIES = [
  "Computer Science",
  "Software Engineering",
  "Systems",
  "Networking",
  "Artificial Intelligence",
  "Mathematics",
  "Engineering",
  "Science & Sustainability",
  "Business & Economics",
  "General Reading",
] as const;

export const PROHIBITED_SUBMISSION_TERMS: { term: string; reason: string }[] = [
  { term: "mould", reason: "Mouldy or fungal-damaged items cannot be stored at the collection point." },
  { term: "mold", reason: "Mouldy or fungal-damaged items cannot be stored at the collection point." },
  { term: "mouldy", reason: "Mouldy items cannot be accepted for hygiene and collection safety." },
  { term: "moldy", reason: "Mouldy items cannot be accepted for hygiene and collection safety." },
  { term: "water damaged", reason: "Severely water-damaged books cannot be accepted into shared inventory." },
  { term: "severely damaged", reason: "Severely damaged books are not eligible for campus sharing." },
  { term: "torn pages", reason: "Books with torn pages must be repaired or excluded from intake." },
  { term: "missing pages", reason: "Incomplete books with missing pages cannot be shared." },
  { term: "rare edition", reason: "Rare editions exceed CampusBookShare's ordinary printed-book policy." },
  { term: "signed edition", reason: "Signed/collectible editions cannot be accepted under CampusBookShare's ordinary printed-book policy." },
  { term: "collectible", reason: "Collectible items are excluded; submit ordinary printed books only." },
  { term: "non-book", reason: "Non-book items cannot be submitted to CampusBookShare." },
  { term: "magazine", reason: "Magazines and periodicals are not eligible for sharing." },
  { term: "newspaper", reason: "Newspapers are not eligible for sharing." },
  { term: "loose sheets", reason: "Loose sheets/binders cannot be accepted; submit bound printed books only." },
  { term: "photocopy", reason: "Photocopied material cannot be accepted due to copyright and condition rules." },
];

export function validateBookSuitability(input: {
  title: string;
  description: string;
  conditionNotes: string;
  category: string;
}): string[] {
  const combined = `${input.title} ${input.description} ${input.conditionNotes} ${input.category}`.toLowerCase();
  const seenReasons = new Set<string>();
  const errors: string[] = [];

  for (const { term, reason } of PROHIBITED_SUBMISSION_TERMS) {
    if (combined.includes(term) && !seenReasons.has(reason)) {
      seenReasons.add(reason);
      errors.push(`Rejected term "${term}": ${reason}`);
    }
  }
  return errors;
}

const MAX_DATA_URL_LENGTH = 2_000_000;

export function isValidPhotoUrl(url: string | null | undefined): boolean {
  if (!url) return true;
  if (url === FALLBACK_BOOK_IMAGE) return true;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(url)) {
    return url.length <= MAX_DATA_URL_LENGTH;
  }
  if (url.startsWith("https://")) return true;
  return url.startsWith("/uploads/") && !url.includes("..");
}

/**
 * Determines whether an AVAILABLE book qualifies for the 90-day idle-stock review.
 * Considers `lastLoanedAt` if present, otherwise `createdAt`.
 * If the owner renewed storage (`ownerConsentAction === "RENEW_STORAGE"`),
 * the 90-day clock restarts from `ownerConsentAt`.
 */
export function getIdleDays(book: {
  lastLoanedAt: Date | string | null;
  createdAt: Date | string;
  ownerConsentAction?: string | null;
  ownerConsentAt?: Date | string | null;
}): number {
  let baseline = book.lastLoanedAt ? new Date(book.lastLoanedAt) : new Date(book.createdAt);

  if (book.ownerConsentAction === "RENEW_STORAGE" && book.ownerConsentAt) {
    const renewed = new Date(book.ownerConsentAt);
    if (renewed.getTime() > baseline.getTime()) {
      baseline = renewed;
    }
  }

  return Math.max(0, daysBetween(baseline));
}

export function isBookIdleCandidate(book: {
  status: string;
  lastLoanedAt: Date | string | null;
  createdAt: Date | string;
  ownerConsentAction?: string | null;
  ownerConsentAt?: Date | string | null;
}): boolean {
  if (book.status !== "AVAILABLE") return false;
  return getIdleDays(book) >= IDLE_STOCK_DAYS;
}

// ---------------------------------------------------------------------------
// Module 1 Schemas
// ---------------------------------------------------------------------------

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Full name is required.").max(120),
  matricNo: z
    .string()
    .trim()
    .min(4, "Matric number must be at least 4 characters.")
    .max(24)
    .regex(/^[A-Za-z0-9-]+$/, "Matric number may only contain letters, numbers, and hyphens."),
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address.")
    .max(150)
    .refine(
      (val) => isStudentUsmEmail(val),
      "Student email must end with @student.usm.my."
    ),
  password: z.string().min(6, "Password must be at least 6 characters.").max(100),
});

export const verifyCampusOtpSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Please enter the 6-digit OTP code."),
});

export const appealSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(15, "Please explain your appeal in at least 15 characters.")
    .max(1000, "Appeal reason cannot exceed 1000 characters."),
});

export const adminAppealDecisionSchema = z.object({
  decision: z.enum(["APPROVED", "REJECTED"]),
  adminNotes: z
    .string()
    .trim()
    .min(3, "Please provide review notes.")
    .max(500),
  resetNoShows: z.boolean().optional(),
});

export const adminRestrictionActionSchema = z.object({
  action: z.enum([
    "INCREMENT_NO_SHOW",
    "RESET_NO_SHOW",
    "APPLY_7D_RESTRICTION",
    "CLEAR_RESTRICTION",
    "SET_RESTRICTED_LIST",
  ]),
  reason: z.string().trim().max(400).optional(),
  isRestrictedList: z.boolean().optional(),
});

// ---------------------------------------------------------------------------
// Module 2 Schemas
// ---------------------------------------------------------------------------

const bookCopySubmissionBaseSchema = z.object({
  title: z.string().trim().min(2, "Title is required").max(200),
  author: z.string().trim().min(2, "Author is required").max(150),
  isbn: z.string().trim().max(32).optional().nullable(),
  category: z.string().trim().min(2, "Category is required").max(80),
  description: z.string().trim().min(5, "Description is required").max(1000),
  originalRetailPriceSen: z
    .number()
    .int("Original retail price must be in whole sen")
    .min(100, "Original retail price must be at least RM 1.00"),
  conditionGrade: z.enum(["LIKE_NEW", "GOOD", "FAIR"]),
  approvedValueSen: z
    .number()
    .int("Replacement value must be in whole sen")
    .min(100, "Minimum value is RM 1.00"),
  lengthCm: z
    .number()
    .positive("Length must be positive")
    .max(MAX_LENGTH_CM, `Length cannot exceed ${MAX_LENGTH_CM} cm`),
  widthCm: z
    .number()
    .positive("Width must be positive")
    .max(MAX_WIDTH_CM, `Width cannot exceed ${MAX_WIDTH_CM} cm`),
  thicknessCm: z
    .number()
    .positive("Thickness must be positive")
    .max(MAX_THICKNESS_CM, `Thickness cannot exceed ${MAX_THICKNESS_CM} cm`),
  conditionNotes: z.string().trim().min(3, "Condition notes are required").max(500),
  conditionPhotoUrl: z.string().trim().optional().nullable(),
});

function enforceRetailPriceCap(
  data: { originalRetailPriceSen: number; approvedValueSen: number },
  ctx: z.RefinementCtx
) {
  if (data.approvedValueSen > data.originalRetailPriceSen) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["approvedValueSen"],
      message: "Approved replacement value cannot exceed the original retail price.",
    });
  }
}

export const bookCopySubmissionSchema =
  bookCopySubmissionBaseSchema.superRefine(enforceRetailPriceCap);

export const bookSubmitApiSchema = bookCopySubmissionBaseSchema
  .extend({
    isOrdinaryPrintedBook: z.literal(true, {
      errorMap: () => ({
        message: "Confirm this is an ordinary printed book (not a magazine, loose sheets, or non-book item).",
      }),
    }),
    isNotRareOrCollectible: z.literal(true, {
      errorMap: () => ({
        message: "Confirm this book is not a rare, signed, or collectible edition.",
      }),
    }),
    isGoodPhysicalCondition: z.literal(true, {
      errorMap: () => ({
        message: "Confirm this book is clean and free from mould, water damage, or missing pages.",
      }),
    }),
  })
  .superRefine(enforceRetailPriceCap);

export const adminIntakeApproveSchema = z.object({
  copyId: z
    .string()
    .trim()
    .regex(/^CBS-\d{4}-\d{4,}$/, "Copy ID must follow the format CBS-YYYY-XXXX (e.g. CBS-2026-0013)."),
  originalRetailPriceSen: z
    .number()
    .int("Original retail price must be in whole sen.")
    .min(100, "Original retail price must be at least RM 1.00.")
    .optional(),
  conditionGrade: z.enum(["LIKE_NEW", "GOOD", "FAIR"]).optional(),
  approvedValueSen: z
    .number()
    .int("Approved value must be in whole sen.")
    .min(100, "Minimum value is RM 1.00."),
  shelfLocation: z
    .string()
    .trim()
    .min(3, "Shelf location is required (e.g. Rack C - Shelf 2).")
    .max(80),
  conditionNotes: z.string().trim().min(3).max(500).optional(),
});

export const adminIntakeRejectSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(5, "Please provide a clear rejection reason (at least 5 characters).")
    .max(400),
});

export const adminShelfUpdateSchema = z.object({
  shelfLocation: z
    .string()
    .trim()
    .min(3, "Shelf location must be at least 3 characters.")
    .max(80),
  conditionNotes: z.string().trim().min(3).max(500).optional(),
});

export const ownerConsentSchema = z.object({
  action: z.enum(["RENEW_STORAGE", "RETRIEVE", "DONATE"]),
});

// ---------------------------------------------------------------------------
// Module 3 Schemas
// ---------------------------------------------------------------------------

export const reserveBookSchema = z.object({
  bookCopyId: z.string().trim().min(1, "Book copy ID is required."),
});

export const collectLoanSchema = z.object({
  verifiedCopyId: z.string().trim().min(1, "Please verify the Copy ID before issuing."),
  verifiedMatricNo: z.string().trim().min(1, "Please verify the student matric number before issuing."),
  matricCardVerifiedOnPickup: z.literal(true, {
    errorMap: () => ({
      message:
        "You must confirm physical USM Matric Card verification before issuing the book.",
    }),
  }),
  notes: z.string().trim().max(300).optional(),
});

export const returnInspectionSchema = z.object({
  outcome: z.enum(["OK", "DAMAGED_DISPUTED"]),
  returnConditionNotes: z
    .string()
    .trim()
    .min(3, "Return condition notes are required (at least 3 characters).")
    .max(500),
  returnConditionPhotoUrl: z.string().trim().optional().nullable(),
});

export const escalateOverdueSchema = z.object({
  reason: z.string().trim().min(5, "Reason must be at least 5 characters.").max(400).optional(),
  addToRestrictedList: z.boolean().default(true),
});

// ---------------------------------------------------------------------------
// Module 4 Schemas
// ---------------------------------------------------------------------------

export const adminDepositActionSchema = z.object({
  action: z.enum([
    "CONFIRM",
    "MARK_REFUND_PENDING",
    "PROCESS_REFUND",
    "RESOLVE_DISPUTE",
  ]),
  notes: z.string().trim().max(400).optional(),
  nextCopyStatus: z.enum(["KEEP", "AVAILABLE", "WITHDRAWN"]).optional(),
});

// ---------------------------------------------------------------------------
// Messaging Schemas (Privacy-Preserving In-App Messaging)
// ---------------------------------------------------------------------------

export const createThreadSchema = z
  .object({
    bookCopyId: z.string().trim().min(1).optional(),
    loanId: z.string().trim().min(1).optional(),
    initialMessage: z.string().trim().min(1).max(2000).optional(),
  })
  .refine((v) => Boolean(v.bookCopyId || v.loanId), {
    message: "Provide either bookCopyId or loanId to start a message thread.",
  });

export const sendMessageSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Message cannot be empty.")
    .max(2000, "Message cannot exceed 2000 characters."),
});

// ---------------------------------------------------------------------------
// Academic & Reading Profile Schema (Module 1 + AI Recommendations)
// ---------------------------------------------------------------------------

export const updateAcademicProfileSchema = z.object({
  usmSchool: z.string().trim().max(120).optional().nullable(),
  major: z.string().trim().max(120).optional().nullable(),
  favoriteGenres: z
    .array(z.string().trim().min(1).max(60))
    .max(10, "Select up to 10 reading interests.")
    .default([]),
  readingBio: z.string().trim().max(300).optional().nullable(),
});

export type BookCopySubmissionInput = z.infer<typeof bookCopySubmissionSchema>;
