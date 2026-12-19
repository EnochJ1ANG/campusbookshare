# CampusBookShare — Live Demo & Presentation Guide

**Course:** USM CAT304 Group Project  
**Sustainability Alignment:** UN SDG 12, Target 12.5 (*Substantially reduce waste generation through prevention, reduction, recycling, and reuse*)  
**Stack:** Next.js 15 (App Router) · TypeScript · Tailwind CSS v4 · Prisma ORM v6 · SQLite (`file:./dev.db`)

---

## 1. Quick Startup Commands & Toggling Demo vs. Production Mode

### Demo Mode vs. Production Mode (`DEMO_MODE.flag`)
All presentation helpers (**Demo Quick-Login** on `/login`, **`/admin/demo-tools`**, and the 4 **`/api/admin/demo/*`** simulation/reset routes) are isolated behind a single marker file: **`DEMO_MODE.flag`** in the project root (with optional fallback env var `DEMO_MODE="true"` for cloud platforms like Vercel).

- **Demo Mode (ON):** Keep `DEMO_MODE.flag` in the project root (or set `DEMO_MODE="true"` in `.env`/Vercel).
- **Production Mode (OFF):** Move or delete `DEMO_MODE.flag` out of the project root (and ensure `DEMO_MODE` is not `"true"`). Demo Quick-Login and the Demo Tools nav link disappear completely, and `/admin/demo-tools` + all `/api/admin/demo/*` endpoints return `404 Not Found`. All real features (4 core modules, Credit Score, Retail-Price Valuation, USM Campus OTP, In-App Messaging, AI Recommendations, `.ics` Export, Email Reminders, and `EN | 中文`) stay 100% active.

```bash
npm install
npx prisma db push
npx tsx prisma/seed.ts
npm run dev
```

> **Windows PowerShell note:** If `npm`/`npx` shows an execution policy error, use `npm.cmd` and `npx.cmd` instead (e.g., `npm.cmd run dev`, `npx.cmd prisma studio`).

Useful URLs once running:
- **App:** `http://localhost:3000`
- **Prisma Studio:** `http://localhost:5555` (`npx prisma studio`)
- **Automated 11-Scenario Verification:** `npm run verify:scenarios` (runs all 6 proposal acceptance tests + valuation, credit-tier, USM identity/Matric Card, out-of-band email/`.ics` reminders & AI recommendations against a temporary local server and restores the clean seed state)
- **Production Build Check:** `npm run build`

---

## 2. Demo Login Credentials

All accounts are available in the subtle **Demo Quick-Login** panel on `/login`.

| Role | Name | Matric No | Email | Password | Seeded State for Demo |
|---|---|---|---|---|---|
| **ADMIN** | Dr. Nurul Huda binti Ahmad | `USM-ADMIN-001` | `admin@usm.my` | `admin123` | Full admin desk, intake, deposits, reminders, demo tools |
| **STUDENT 1** | Aiman Hakim bin Roslan | `161001` | `student1@student.usm.my` | `student123` | **Trusted (`130/150`, 40% off)** · Eligible (`1 / 2` slots — active loan `CBS-2026-0009` RM 132.00); owns `PENDING_INSPECTION` `CBS-2026-0006` (retail RM 200.00) |
| **STUDENT 2** | Lim Wei Jie | `161002` | `student2@student.usm.my` | `student123` | **Standard (`100/150`, 20% off)** · Holds `RESERVED` `CBS-2026-0008`; owns **95-day idle** book `CBS-2026-0004` |
| **STUDENT 3** | Priya Nair a/p Subramaniam | `161003` | `student3@student.usm.my` | `student123` | **High Risk (`55/150`, 0% off, blocks > RM 100.00)** · Blocked (`OVERDUE_LOAN` 15 days on `CBS-2026-0010`), `noShowCount60d: 1`, **1 Pending Appeal** |

> Before starting your live presentation, click **Reset Database to Clean Seed State** inside `/admin/demo-tools` (or run `npx tsx prisma/seed.ts`) so every team member gets the exact seeded records below.

---

## 3. 10-Minute 4-Person Walkthrough Script (~2.5 min each)

### Presenter 1 — Module 1: User, Auth & Borrowing Eligibility (0:00 – 2:30)
1. **Show Home Page (`/`)**: Briefly introduce CampusBookShare, UN SDG 12 Target 12.5 summary widget, and click **Sign In**.
2. **Demo Quick-Login (`/login`)**: Click **Aiman Hakim (Student 1)**.
   - Redirects to **`/account`**.
   - Expected output: **Eligible to Reserve**, **Occupied Slots: `1 / 2`**, active loan `CBS-2026-0009`.
3. **Show Blocked Student**: Sign Out → `/login` → click **Priya Nair (Student 3)**.
   - Expected output on **`/account`**: **Temporarily Blocked**, red reason badge **`OVERDUE_LOAN`** pointing to `CBS-2026-0010`, **No-Shows (60d): `1`**, and pending appeal history.
4. **Show RBAC Guard**: Try navigating to `/admin` as Student 3.
   - Expected output: Redirected back to `/account?notice=admin_only` (strict role separation).
5. **Admin Appeals & Restriction Review**: Sign Out → Quick-Login as **Admin** → open **`/admin/users`**.
   - Point out Priya's pending appeal, the **Approve & Clear / Reject** controls, and the **Apply 7-Day Restriction** button (disabled until `noShowCount60d >= 2`).

---

### Presenter 2 — Module 2: Catalogue, Intake & 90-Day Idle Stock (2:30 – 5:00)
1. **Searchable Catalogue (`/catalogue`)**:
   - Filter by category or search `"Algorithms"`. Click **`CBS-2026-0001`**.
   - Expected output on **`/catalogue/[id]`**: Scannable **SVG QR Code badge** for `CBS-2026-0001`, shelf location `Rack A - Shelf 1`, **Original Retail Price `RM 220.00`**, **Condition Grade `Like New (75%)`**, **Approved Replacement Value `RM 165.00`**, physical dimensions (`25.4 × 20.3 × 5.1 cm`), and (when signed in as a student) the personalized **Your Tiered Simulated Deposit** breakdown.
2. **Owner Submission Validation & Calculator (`/submit-book` as Student 1)**:
   - Briefly show the **Suggested Replacement Value Calculator**: enter Original Retail Price (e.g. `RM 180.00`), pick Condition Grade (`LIKE_NEW` 75% / `GOOD` 55% / `FAIR` 35%), click **Apply Suggested Value**, and show client + server rejection when value exceeds original retail price, size exceeds `30 × 25 × 8 cm`, or prohibited keywords (`"mouldy"`) appear.
3. **Admin Intake Approval (`/admin/inventory` as Admin)**:
   - Under **Pending Intake Inspection**, approve **`CBS-2026-0006`** (*Computer Networking*, retail `RM 200.00`, `GOOD` 55%, approved `RM 110.00`): assign unique Copy ID (e.g., `CBS-2026-0013`), use the calculator or verify `≤ retail price`, assign `Rack C - Shelf 2` → click **Approve → AVAILABLE** (automatically awards **`+15` credit score** to owner Student 1).
   - Point out inline shelf editing and **Inspect** copy history modal.
4. **90-Day Idle-Stock & Owner Consent (`/admin/idle-stock` → `/my-books`)**:
   - On `/admin/idle-stock`, locate **`CBS-2026-0004`** (*Operating System Concepts*, **95 days idle**).
   - Click **Withdraw (Blocked — Needs Consent)** to prove **no automatic disposal** is allowed (error message shown).
   - Click **Flag Idle & Notify Owner (14-Day Window)**.
   - Switch to **Student 2 (`Lim Wei Jie`)** → **`/my-books`**: see the amber 14-day idle notice with explicit **Renew Storage / Arrange Retrieval / Donate** buttons. (Click **Renew Storage** or **Arrange Retrieval** to show live status transition & shelf release.)

---

### Presenter 3 — Module 3: Reservations, Circulation & Disputes (5:00 – 7:30)
1. **Reserve + Two-Slot Enforcement (as Student 1 on `/catalogue`)**:
   - Open an available book not owned by Student 1 (e.g., **`CBS-2026-0002`** *Clean Code*, approved `RM 65.00`).
   - Because Student 1 is **Trusted (`130/150`)**, the upfront simulated deposit receives a **40% discount** (`RM 39.00`), while liability note clarifies full replacement liability stays `RM 65.00`.
   - Click **Reserve This Book (RM 39.00)**.
   - Expected output: Reservation confirmed, pickup deadline (**2 operating days**, skipping weekends), auto-generated simulated **Deposit Ref `DEP-YYYYMM-XXXX`** (`REQUIRED`), slots now **`2 / 2`**.
   - Open **`CBS-2026-0005`** (*Atomic Habits*) → confirm Student 1 is blocked (**`SLOTS_FULL`**).
   - Visit **`/my-loans`**: show active reservation countdown, Deposit Ref, **"No renewals in v1"**, and Student **Cancel Reservation** button.
2. **Admin Circulation Desk (`/admin/circulation` as Admin)**:
   - **Collect / Issue tab**: Verify Copy ID & Matric No → click **Confirm Deposit & Issue (14d)** (Deposit → `CONFIRMED`, Copy/Loan → `ON_LOAN`, `dueDate` = +14 calendar days).
   - **Expiry & No-Shows tab**: Mention `/admin/demo-tools` → **Simulate Pickup Timeout (+3 Operating Days)**, then click **Run Expiry Check** to show `EXPIRED` + `isUnexcusedNoShow = true` + incremented `noShowCount60d`.
   - **Return Inspection tab**: Click **Inspect Return** on an active loan to show the **side-by-side intake photo vs. return photo/notes** comparison. Explain both outcomes:
     - **Condition OK** → `AVAILABLE` + `REFUND_PENDING`
     - **Flag Damaged / Disputed** → `UNDER_REVIEW` + `DISPUTED_SETTLED`
   - **Overdue & Escalation tab**: Show **`CBS-2026-0010`** (**15 days overdue**) inside the red **Escalation Queue (≥ 14 Days Overdue)** → click **Escalate & Restrict User** (`ESCALATED` + `isRestrictedList = true`).

---

### Presenter 4 — Module 4: Deposits, Notifications, SDG 12 & Audit (7:30 – 10:00)
1. **Simulated Deposit Ledger (`/admin/deposits` as Admin)**:
   - Highlight the disclaimer banner: *"Simulated Deposit Ledger — Reference IDs only; no live payment gateway or real funds."*
   - Show all values formatted from whole integer sen as `RM XX.XX`.
   - Demonstrate **Process Refund → REFUNDED** (or **Resolve Dispute → DISPUTED_SETTLED** with notes and next copy status on `CBS-2026-0011`).
2. **Notification & Reminder Center (`/notifications` + Navbar Bell Icon)**:
   - Click **Run Due-Date Reminder Sweep** to generate deduplicated `REMINDER_3D`, `REMINDER_DUE`, and `OVERDUE_ALERT` notifications.
   - Show the live unread badge count in the top header and click **Mark as read**.
3. **Admin Overview & UN SDG 12 Impact Dashboard (`/admin`)**:
   - Walk through the 6 live KPI cards, **Completed Book Reuses**, **Est. Student Cost Saved (RM)**, **Est. Paper Waste Prevented (0.5 kg/book)**, category bar chart, and copy-status donut chart.
   - Click **Export Circulation CSV** or **Export Deposit Ledger CSV** to demonstrate instant downloadable reports.
4. **Audit Trail (`/admin/audit`)**:
   - Filter by `entityType` (e.g., `Deposit` or `BookCopy`) or `role` (`ADMIN` / `STUDENT`) to prove end-to-end accountability across every action taken during the presentation.

---

## 4. Additional Enhancements to Highlight

### Student Academic Profile & Dual-Mode AI Book Recommendations (`/account` & `/`)
- **3 Distinct Demo Student Profiles (switch on `/login` to see homepage picks change live):**
  - **Student 1 (`Aiman Hakim`):** School of Computer Sciences · Software Engineering (`Computer Science`, `Software Engineering`, `AI & Data`)
  - **Student 2 (`Lim Wei Jie`):** School of Management · Business Analytics (`Business & Economics`, `Self-Improvement`, `Sustainability`)
  - **Student 3 (`Priya Nair`):** School of Mathematical Sciences · Applied Mathematics (`Mathematics`, `Algorithms`, `General Reading`) — High Risk (`55/150`), so `> RM 100.00` books are automatically filtered out.
- **Edit Preferences Live:** Open **`/account` → Academic & Reading Profile** to switch USM School, Major, genre chips, or reading goal (`PATCH /api/account/profile`), then return to **`/`** to see refreshed AI recommendations with match percentages and personalized discounted deposit previews.
- **Dual-Mode Engine (`src/lib/ai-recommender.ts`):**
  - **Offline/Demo Mode (`Smart Content-Based Engine`):** Deterministic weighted scoring (+40 genre, +35 school/major, +15 bio/past loans, +10 SDG/popularity) with full EN & 中文 reasons.
  - **Live Gemini AI Mode:** Set `GEMINI_API_KEY` in `.env` to enable live **`gemini-2.5-flash`** recommendations (with 8s timeout and automatic fallback to Smart Engine).

### Out-of-Band Email Reminders, Vercel Cron & `.ics` Calendar Export
- **Dual-Mode Campus Email Reminders (`src/lib/mailer.ts`):**
  - Offline/local demos automatically save formatted reminder emails to `EmailOutbox` (`SIMULATED_OUTBOX` / `SIMULATED`) — never fails without internet or API keys.
  - To enable **live email delivery** via Resend, set `RESEND_API_KEY` (and optional `EMAIL_FROM`) in `.env`.
- **Daily Vercel Cron (`vercel.json` + `/api/cron/reminders`):**
  - Scheduled at `0 1 * * *` (01:00 UTC = **09:00 AM Malaysia Time**). Optionally set `CRON_SECRET` in `.env` to protect the endpoint with `Authorization: Bearer <secret>`.
- **Where to Preview During Demo:**
  - **Admin (`/admin` → Campus Email Log tab):** View all dispatched/simulated emails, click any row to inspect the full formatted email modal, or trigger **Run Due-Date Reminder Sweep** directly.
  - **Student (`/notifications` → Simulated Campus Email Inbox tab):** Preview emails sent to their `@student.usm.my` address (`REMINDER_3D`, `REMINDER_DUE`, `OVERDUE_ALERT`, `IDLE_NOTICE`).
- **One-Click Phone Calendar Export (`/my-loans`):** Every `ON_LOAN` / `OVERDUE` card includes **Add to Calendar (.ics)** (`GET /api/loans/[id]/calendar.ics`) exporting an RFC 5545 file with 09:00–17:00 MYT event window and two alarms: **3 days before (`-P3D`)** and **due-date morning (`-PT1H`)**.

### USM Campus Identity Binding & Physical Matric Card Pickup (30-Second Demo)
- **Registration Domain Guard (`/register`):** Try registering with `@gmail.com` (rejected immediately). Register with a valid `@student.usm.my` email and unique Matric No. → account starts **Unverified** and opens the **Simulated USM Student Inbox** showing the 6-digit OTP (10-minute validity).
- **Eligibility Lock:** Unverified students are blocked (`CAMPUS_UNVERIFIED`) from reserving books until they enter the 6-digit OTP (on `/register` or later on `/account`). Verification writes `CAMPUS_IDENTITY_VERIFIED` to `AuditLog` and displays the green **`USM Verified`** badge on `/account`, navbar, and `/admin/users`.
- **Physical Matric Card Pickup Check (`/admin/circulation` → Collect / Issue):** The borrower identity panel displays full name, `matricNo`, `@student.usm.my` email, and `USM Verified` badge. The **Confirm Deposit & Issue (14d)** button stays disabled (and rejected `400` on backend) until the admin ticks *"Verified physical USM Matric Card matches borrower's name and Matric No. (no proxy/account sharing)"*, recording `matricCardVerifiedOnPickup: true` and `verifiedByAdminId`.

### Retail-Price-Capped Valuation & Borrower Credit Score Tiers
- **Condition-Based Valuation:** Hard RM 100 book cap is replaced by `0 < approvedValueSen <= originalRetailPriceSen`, supported by a live calculator (`LIKE_NEW` 75%, `GOOD` 55%, `FAIR` 35%) on `/submit-book` and `/admin/inventory`.
- **Credit Score Tiers (`0–150`, default `100`):**
  - **Trusted (`≥ 120`):** `40%` upfront deposit discount (pay `60%`).
  - **Standard (`90–119`):** `20%` upfront deposit discount (pay `80%`).
  - **Watchlist (`60–89`):** `0%` discount (pay `100%`).
  - **High Risk (`< 60`):** `0%` discount (`100%`) AND blocked (`HIGH_RISK_VALUE_LIMIT`) from reserving books with `approvedValueSen > RM 100.00`.
- **Automatic Deltas (each logged to `AuditLog` + `Notification`):** Clean on-time return `+10`, Book approved `+15`, Unexcused no-show expiry `-15`, Overdue return `-20`, 14-day escalation `-20`, Damage dispute on return `-30`.
- **Liability Clarity:** Upfront credit discounts only reduce the simulated deposit held; full replacement liability remains the book's approved replacement value.

### Privacy-Preserving In-App Messaging (`/messages`)
- **Entry points:**
  - On **`/catalogue/[id]`**: logged-in non-owners see **"Ask Book Owner"** (creates or resumes a thread linked to that `BookCopy`).
  - On **`/my-loans`**: every reservation and loan card has **"Message Admin"** (creates or resumes a thread linked to that `LoanReservation`).
- **Inbox (`/messages`):** Two-column layout with conversation list (linked Copy ID/title, other party's name & role badge, unread count) and message thread.
- **Navbar unread badge:** Live message icon + unread count next to the notification bell.
- **Privacy & policy guardrail:** No personal phone numbers are stored or displayed; every chat thread displays the Campus Collection Point reminder banner.
- **Seeded sample conversations:**
  1. `CBS-2026-0001` — Student 2 asking Owner Student 1 about edition & highlighting (unread for Student 1).
  2. `CBS-2026-0008` — Student 2 asking Admin about pickup hours (unread for Student 2).

### English / Simplified Chinese (`EN | 中文`) Language Switcher
- Toggle located in the top navigation bar (Desktop & Mobile) and on `/login`.
- Persists preference in `localStorage` (`cbs_lang`) without changing any URL paths or breaking auth redirects.
- Localizes navigation, auth forms, catalogue/filters, submission validation messages, status badges, reservation/loan cards, admin KPIs, SDG 12 panel, messaging UI, and Demo Simulation Toolbar.
- Monetary values remain strictly formatted as **`RM XX.XX`** in both languages.

---

## 5. Q&A Cheat Sheet

- **Why store money in integer `sen` (`approvedValueSen`)?** Prevents floating-point rounding bugs (e.g., `0.1 + 0.2 !== 0.3`). Every UI view and CSV export formats through `formatRM(sen)`.
- **Are real payments processed?** No. Deposits are strictly simulated reference IDs (`DEP-YYYYMM-XXXX`).
- **Can idle books be automatically thrown away?** No. Withdrawal to `WITHDRAWN` is strictly blocked (`HTTP 400`) unless the owner explicitly records `RETRIEVE` or `DONATE` consent.
- **How are race conditions prevented when two students reserve the last copy?** `POST /api/loans/reserve` runs `checkBorrowingEligibility(userId, tx)` and an atomic conditional `updateMany({ where: { id, status: "AVAILABLE" } })` inside `prisma.$transaction`.
- **How do we know all 11 acceptance scenarios work?** Run `npm run verify:scenarios` (`scripts/verify-scenarios.ts`) — all 6 proposal scenarios plus valuation cap, credit-tier discount/High-Risk checks, USM Campus Identity/Matric Card verification, out-of-band email/`.ics` reminders, and AI recommendations pass end-to-end against live API routes and Prisma SQLite.
