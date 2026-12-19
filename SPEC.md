# CampusBookShare — System Architecture & Specification

**Course:** USM CAT304 Group Project  
**Sustainability Alignment:** UN SDG 12, Target 12.5 — *Substantially reduce waste generation through prevention, reduction, recycling, and reuse* (extending the lifecycle of printed university textbooks and general reading books across student cohorts).

---

## 1. Technology Stack

| Layer | Technology | Notes |
|---|---|---|
| Framework | Next.js 15 (App Router) | Server Components for direct Prisma reads, Route Handlers for API endpoints |
| Language | TypeScript 5 | Strict typing across models, utilities, and UI |
| Styling | Tailwind CSS v4 | Neutral light academic theme with emerald/teal sustainability accents |
| Icons | `lucide-react` | Consistent stroke icons across navigation, cards, and status badges |
| ORM & Database | Prisma ORM v6 + SQLite (`file:./dev.db`) | Relational schema with enums, indexes, and foreign-key integrity |
| Validation & Security | `zod` + `bcryptjs` | Schema validation for business constraints; pure-JS password hashing |
| File Uploads | Local disk (`/public/uploads`) | Validated image uploads with SVG fallback placeholder (`/images/book-placeholder.svg`) |

---

## 2. Module Architecture

### Module 1 — Identity, Restrictions & Appeals
- Manages `User` accounts (`STUDENT` and `ADMIN`) keyed by unique `matricNo` and `email`.
- Tracks `noShowCount60d` (unexcused pickup no-shows within a rolling 60-day window), temporary restriction expiry (`restrictedUntil`), restricted-list flag (`isRestrictedList`), and `restrictionReason`.
- Supports formal student `Appeal` submissions (`PENDING`, `APPROVED`, `REJECTED`) with admin review notes and `reviewedAt` timestamp.

### Module 2 — Catalog, Inspection & Idle-Stock Lifecycle
- Manages physical book copies (`BookCopy`) identified by a human-readable unique `copyId` (e.g., `CBS-2026-0001`).
- Enforces submission & collection-point storage constraints:
  - Maximum approved deposit/replacement value: **RM 100.00** (`approvedValueSen <= 10000`, stored in whole Malaysian sen).
  - Maximum physical dimensions: **30 cm (L) × 25 cm (W) × 8 cm (T)**.
- Supports local condition photo uploads stored in `/public/uploads` with a clean academic SVG placeholder fallback.
- Lifecycle states: `PENDING_INSPECTION` → `AVAILABLE` → `RESERVED` → `ON_LOAN` → (`OVERDUE` | `UNDER_REVIEW` | `AVAILABLE`) or `WITHDRAWN`.
- **90-day idle-stock review**: tracks `lastLoanedAt`, `idleFlaggedAt`, `idleNoticeDeadline`, and owner decision (`ownerConsentAction`: `NONE` | `RENEW_STORAGE` | `RETRIEVE` | `DONATE`) with `ownerConsentAt`.

### Module 3 — Reservations, Loans, Returns & Disputes
- Manages `LoanReservation` records linking a `BookCopy` and borrower (`User`).
- **Pickup window**: `pickupDeadline` is calculated as **2 collection-point operating days** after reservation, skipping weekends (Saturday & Sunday).
- **Loan duration**: `dueDate` is **14 calendar days** from `collectedAt`. **No renewals in v1.**
- Tracks return condition notes/photo, `hasDamageDispute`, and `isUnexcusedNoShow`.
- Lifecycle states: `RESERVED`, `EXPIRED`, `ON_LOAN`, `RETURNED`, `OVERDUE`, `ESCALATED`.

### Module 4 — Simulated Deposits, Notifications & Audit Trail
- **Strictly simulated deposits (`Deposit`)**: One-to-one with `LoanReservation`, using unique reference codes (`DEP-YYYYMM-XXXX`). **No live payment gateway** is integrated.
- `amountSen` always equals `BookCopy.approvedValueSen` and is displayed exclusively via `formatRM(sen)` as `RM XX.XX`.
- Deposit states: `REQUIRED`, `CONFIRMED`, `REFUND_PENDING`, `REFUNDED`, `DISPUTED_SETTLED`.
- **`Notification`**: Structured in-app alerts (`REMINDER_3D`, `REMINDER_DUE`, `OVERDUE_ALERT`, `IDLE_NOTICE`, `RESTRICTION`, `SYSTEM`).
- **`AuditLog`**: Append-only trail recording actor, action type, entity type/ID, summary, and timestamp via the shared `auditLog()` helper used across all mutations.

---

## 3. Data Model Summary

| Model | Key Fields & Constraints | Relations |
|---|---|---|
| `User` | `id`, `name`, `matricNo` (unique), `email` (unique), `passwordHash`, `role` (`STUDENT` \| `ADMIN`), `noShowCount60d`, `restrictedUntil?`, `isRestrictedList`, `restrictionReason?`, `createdAt` | `appeals`, `ownedBooks`, `loans`, `deposits`, `notifications`, `auditLogs` |
| `Appeal` | `id`, `userId`, `reason`, `status` (`PENDING` \| `APPROVED` \| `REJECTED`), `adminNotes?`, `createdAt`, `reviewedAt?` | `user` |
| `BookCopy` | `id`, `copyId` (unique), `ownerId`, `title`, `author`, `isbn?`, `category`, `description`, `approvedValueSen` (<= 10000), `lengthCm` (<= 30), `widthCm` (<= 25), `thicknessCm` (<= 8), `conditionNotes`, `conditionPhotoUrl?`, `shelfLocation?`, `status`, `lastLoanedAt?`, `idleFlaggedAt?`, `idleNoticeDeadline?`, `ownerConsentAction`, `ownerConsentAt?`, `createdAt` | `owner`, `loans` |
| `LoanReservation` | `id`, `copyId`, `borrowerId`, `status`, `reservedAt`, `pickupDeadline`, `collectedAt?`, `dueDate?`, `returnedAt?`, `returnConditionNotes?`, `returnConditionPhotoUrl?`, `hasDamageDispute`, `isUnexcusedNoShow` | `bookCopy`, `borrower`, `deposit?` |
| `Deposit` | `id`, `loanId` (unique), `borrowerId`, `amountSen`, `referenceId` (unique), `status`, `notes?`, `updatedAt` | `loan`, `borrower` |
| `Notification` | `id`, `userId`, `type`, `title`, `message`, `isRead`, `createdAt` | `user` |
| `AuditLog` | `id`, `actorId?`, `actionType`, `entityType`, `entityId`, `summary`, `createdAt` | `actor?` |

---

## 4. Directory Structure

```text
├── prisma/
│   ├── schema.prisma          # SQLite schema & enums for all 7 models
│   ├── seed.ts                # Idempotent seed script (4 users, 12 books, loans, deposits, logs)
│   └── migrations/            # Prisma migrations
├── public/
│   ├── images/
│   │   └── book-placeholder.svg
│   └── uploads/               # Local uploaded book condition/return photos
├── src/
│   ├── app/
│   │   ├── globals.css        # Tailwind CSS v4 theme & clean academic font stack
│   │   ├── layout.tsx         # Root layout wrapping AppShell
│   │   ├── page.tsx           # Overview Dashboard (KPIs, alerts, catalog preview, audit log)
│   │   ├── catalog/page.tsx   # Full book catalog view
│   │   ├── loans/page.tsx     # Loans, reservations & simulated deposits view
│   │   ├── admin/page.tsx     # Admin operations (inspection, idle-stock, overdue, appeals, audit)
│   │   └── api/
│   │       ├── health/route.ts   # Database health & record counts endpoint
│   │       └── uploads/route.ts  # Local image upload handler
│   ├── components/
│   │   ├── AppShell.tsx       # Responsive sidebar + top header navigation
│   │   └── StatusBadge.tsx    # Accessible badges for copy, loan, deposit & appeal statuses
│   └── lib/
│       ├── prisma.ts          # Singleton PrismaClient
│       ├── format.ts          # formatRM(sen), operating-day/calendar-day helpers, ID generators
│       ├── audit.ts           # auditLog() helper (supports Prisma transactions)
│       ├── constraints.ts     # Business constants & Zod validation schemas
│       └── uploads.ts         # Image upload validator & local disk writer
├── SPEC.md
├── package.json
├── next.config.ts
├── tsconfig.json
└── postcss.config.mjs
```

---

## 5. Seeded Demo Accounts & Data

### Demo Accounts
| Role | Name | Matric No | Email | Password | Notes |
|---|---|---|---|---|---|
| `ADMIN` | Dr. Nurul Huda binti Ahmad | `USM-ADMIN-001` | `admin@usm.my` | `admin123` | Collection-point coordinator |
| `STUDENT` | Aiman Hakim bin Roslan | `161001` | `student1@student.usm.my` | `student123` | Active borrower & book owner |
| `STUDENT` | Lim Wei Jie | `161002` | `student2@student.usm.my` | `student123` | Active reservation holder |
| `STUDENT` | Priya Nair a/p Subramaniam | `161003` | `student3@student.usm.my` | `student123` | `noShowCount60d: 1`, overdue loan, pending appeal |

### Seeded Book Copy Coverage (12 Copies, All 7 Statuses)
- **5 `AVAILABLE`**: Includes 1 copy (`CBS-2026-0001`) with completed loan + refunded deposit history, and 1 copy (`CBS-2026-0004`) with `lastLoanedAt` 95 days ago (ready for 90-day idle-stock review).
- **2 `PENDING_INSPECTION`**: `CBS-2026-0006` and `CBS-2026-0007` awaiting admin inspection and shelf assignment.
- **1 `RESERVED`**: `CBS-2026-0008` with active reservation (`pickupDeadline` = +2 operating days) and `REQUIRED` simulated deposit.
- **1 `ON_LOAN`**: `CBS-2026-0009` collected 5 days ago (`dueDate` = +14 calendar days from collection) with `CONFIRMED` deposit.
- **1 `OVERDUE`**: `CBS-2026-0010` overdue by 15 days (ready for escalation) with `CONFIRMED` deposit.
- **1 `UNDER_REVIEW`**: `CBS-2026-0011` returned with `hasDamageDispute: true` and `REFUND_PENDING` deposit.
- **1 `WITHDRAWN`**: `CBS-2026-0012` withdrawn via owner `RETRIEVE` consent.
