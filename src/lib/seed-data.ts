import bcrypt from "bcryptjs";
import {
  AppealStatus,
  ConditionGrade,
  CopyStatus,
  DepositStatus,
  EmailDeliveryMode,
  EmailDeliveryStatus,
  EmailOutboxType,
  LoanStatus,
  NotificationType,
  OwnerConsentAction,
  Role,
  type BookCopy,
  type PrismaClient,
} from "@prisma/client";
import { prisma as defaultPrisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { calculateDiscountedDeposit } from "@/lib/credit";
import {
  addCalendarDays,
  addOperatingDays,
  formatRM,
  generateCopyId,
  generateDepositRef,
} from "@/lib/format";
import {
  FALLBACK_BOOK_IMAGE,
  LOAN_DURATION_DAYS,
  PICKUP_OPERATING_DAYS,
} from "@/lib/constraints";

function daysAgo(days: number): Date {
  return addCalendarDays(new Date(), -days);
}

export interface SeedSummary {
  users: number;
  bookCopies: number;
  loans: number;
  deposits: number;
  appeals: number;
  notifications: number;
  emailOutbox: number;
  auditLogs: number;
  messageThreads: number;
  directMessages: number;
}

/**
 * Idempotently resets and seeds the CampusBookShare database with:
 * - 1 Admin + 3 Students
 * - 15 realistic university books covering all 7 copy statuses
 * - Loans, simulated deposits, pending appeal, notifications, messages, email outbox, and audit logs
 */
export async function seedDemoDatabase(
  client: PrismaClient = defaultPrisma
): Promise<{ adminId: string; summary: SeedSummary }> {
  // FK-safe reset
  await client.directMessage.deleteMany();
  await client.messageThread.deleteMany();
  await client.auditLog.deleteMany();
  await client.emailOutbox.deleteMany();
  await client.notification.deleteMany();
  await client.deposit.deleteMany();
  await client.loanReservation.deleteMany();
  await client.bookCopy.deleteMany();
  await client.appeal.deleteMany();
  await client.user.deleteMany();

  const [adminHash, studentHash] = await Promise.all([
    bcrypt.hash("admin123", 10),
    bcrypt.hash("student123", 10),
  ]);

  const verifiedAt = new Date();
  const admin = await client.user.create({
    data: {
      name: "Dr. Nurul Huda binti Ahmad",
      matricNo: "USM-ADMIN-001",
      email: "admin@usm.my",
      passwordHash: adminHash,
      role: Role.ADMIN,
      isCampusVerified: true,
      campusVerifiedAt: verifiedAt,
    },
  });

  const student1 = await client.user.create({
    data: {
      name: "Aiman Hakim bin Roslan",
      matricNo: "161001",
      email: "student1@student.usm.my",
      passwordHash: studentHash,
      role: Role.STUDENT,
      creditScore: 130,
      isCampusVerified: true,
      campusVerifiedAt: verifiedAt,
      usmSchool: "School of Computer Sciences",
      major: "Software Engineering",
      favoriteGenres: JSON.stringify([
        "Computer Science",
        "Software Engineering",
        "AI & Data",
      ]),
      readingBio:
        "Preparing for CAT304 software architecture, clean code, and distributed systems.",
    },
  });

  const student2 = await client.user.create({
    data: {
      name: "Lim Wei Jie",
      matricNo: "161002",
      email: "student2@student.usm.my",
      passwordHash: studentHash,
      role: Role.STUDENT,
      creditScore: 100,
      isCampusVerified: true,
      campusVerifiedAt: verifiedAt,
      usmSchool: "School of Management",
      major: "Business Analytics",
      favoriteGenres: JSON.stringify([
        "Business & Economics",
        "Self-Improvement",
        "Sustainability",
      ]),
      readingBio:
        "Exploring sustainable business models, economics, and study productivity habits.",
    },
  });

  const student3 = await client.user.create({
    data: {
      name: "Priya Nair a/p Subramaniam",
      matricNo: "161003",
      email: "student3@student.usm.my",
      passwordHash: studentHash,
      role: Role.STUDENT,
      creditScore: 55,
      isCampusVerified: true,
      campusVerifiedAt: verifiedAt,
      usmSchool: "School of Mathematical Sciences",
      major: "Applied Mathematics",
      favoriteGenres: JSON.stringify([
        "Mathematics",
        "Algorithms",
        "General Reading",
      ]),
      readingBio:
        "Studying linear algebra, discrete math, and algorithmic problem solving.",
      noShowCount60d: 1,
      restrictionReason: "1 unexcused pickup no-show recorded within 60 days",
    },
  });

  const booksData = [
    {
      seq: 1,
      ownerId: student1.id,
      title: "Introduction to Algorithms (3rd Ed.)",
      author: "Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest, Clifford Stein",
      isbn: "978-0262033848",
      category: "Computer Science",
      description: "Comprehensive textbook covering data structures, graph algorithms, and dynamic programming for CAT201/CAT304.",
      originalRetailPriceSen: 22000,
      conditionGrade: ConditionGrade.LIKE_NEW,
      approvedValueSen: 16500,
      lengthCm: 25.4,
      widthCm: 20.3,
      thicknessCm: 5.1,
      conditionNotes: "Good condition; minimal pencil notes in Chapter 3, spine intact.",
      conditionPhotoUrl: FALLBACK_BOOK_IMAGE,
      shelfLocation: "Rack A - Shelf 1",
      status: CopyStatus.AVAILABLE,
      lastLoanedAt: daysAgo(20),
    },
    {
      seq: 2,
      ownerId: student2.id,
      title: "Clean Code: A Handbook of Agile Software Craftsmanship",
      author: "Robert C. Martin",
      isbn: "978-0132350884",
      category: "Software Engineering",
      description: "Practical guide to readable, maintainable code and refactoring practices.",
      originalRetailPriceSen: 11800,
      conditionGrade: ConditionGrade.GOOD,
      approvedValueSen: 6500,
      lengthCm: 23.5,
      widthCm: 17.8,
      thicknessCm: 2.8,
      conditionNotes: "Very good condition; crisp pages with light shelf wear on cover edges.",
      conditionPhotoUrl: FALLBACK_BOOK_IMAGE,
      shelfLocation: "Rack A - Shelf 2",
      status: CopyStatus.AVAILABLE,
      lastLoanedAt: daysAgo(12),
    },
    {
      seq: 3,
      ownerId: student1.id,
      title: "Database System Concepts (7th Ed.)",
      author: "Abraham Silberschatz, Henry F. Korth, S. Sudarshan",
      isbn: "978-0078022159",
      category: "Computer Science",
      description: "Core reference for relational modeling, SQL, transactions, and query optimization.",
      originalRetailPriceSen: 18000,
      conditionGrade: ConditionGrade.LIKE_NEW,
      approvedValueSen: 13500,
      lengthCm: 26.0,
      widthCm: 20.8,
      thicknessCm: 4.5,
      conditionNotes: "Like new; protective plastic wrapper applied.",
      conditionPhotoUrl: FALLBACK_BOOK_IMAGE,
      shelfLocation: "Rack A - Shelf 3",
      status: CopyStatus.AVAILABLE,
      lastLoanedAt: null,
    },
    {
      seq: 4,
      ownerId: student2.id,
      title: "Operating System Concepts (10th Ed.)",
      author: "Abraham Silberschatz, Peter B. Galvin, Greg Gagne",
      isbn: "978-1119800361",
      category: "Systems",
      description: "Essential textbook on processes, scheduling, concurrency, memory management, and file systems.",
      originalRetailPriceSen: 16000,
      conditionGrade: ConditionGrade.GOOD,
      approvedValueSen: 8800,
      lengthCm: 25.5,
      widthCm: 20.5,
      thicknessCm: 3.9,
      conditionNotes: "Good condition; faint corner crease on back cover.",
      conditionPhotoUrl: FALLBACK_BOOK_IMAGE,
      shelfLocation: "Rack B - Shelf 1",
      status: CopyStatus.AVAILABLE,
      lastLoanedAt: daysAgo(95),
    },
    {
      seq: 5,
      ownerId: student3.id,
      title: "Atomic Habits",
      author: "James Clear",
      isbn: "978-0735211292",
      category: "General Reading",
      description: "Popular non-fiction on building small habits and effective personal study routines.",
      originalRetailPriceSen: 7500,
      conditionGrade: ConditionGrade.LIKE_NEW,
      approvedValueSen: 5500,
      lengthCm: 21.6,
      widthCm: 14.0,
      thicknessCm: 2.3,
      conditionNotes: "Very good; no highlighting or folded pages.",
      conditionPhotoUrl: FALLBACK_BOOK_IMAGE,
      shelfLocation: "Rack C - Shelf 1",
      status: CopyStatus.AVAILABLE,
      lastLoanedAt: daysAgo(30),
    },
    {
      seq: 6,
      ownerId: student1.id,
      title: "Computer Networking: A Top-Down Approach (8th Ed.)",
      author: "James F. Kurose, Keith W. Ross",
      isbn: "978-0136681557",
      category: "Networking",
      description: "Application-layer-first approach to modern computer networks, HTTP, TCP/IP, and security.",
      originalRetailPriceSen: 20000,
      conditionGrade: ConditionGrade.GOOD,
      approvedValueSen: 11000,
      lengthCm: 25.8,
      widthCm: 20.4,
      thicknessCm: 3.7,
      conditionNotes: "Submitted by owner; light highlighting in Chapter 2.",
      conditionPhotoUrl: FALLBACK_BOOK_IMAGE,
      shelfLocation: null,
      status: CopyStatus.PENDING_INSPECTION,
      lastLoanedAt: null,
    },
    {
      seq: 7,
      ownerId: student3.id,
      title: "Sapiens: A Brief History of Humankind",
      author: "Yuval Noah Harari",
      isbn: "978-0062316097",
      category: "General Reading",
      description: "Accessible overview of human history, societies, and global cooperation.",
      originalRetailPriceSen: 8500,
      conditionGrade: ConditionGrade.GOOD,
      approvedValueSen: 4800,
      lengthCm: 20.3,
      widthCm: 13.5,
      thicknessCm: 3.0,
      conditionNotes: "Pending drop-off inspection; paperback in clean condition.",
      conditionPhotoUrl: FALLBACK_BOOK_IMAGE,
      shelfLocation: null,
      status: CopyStatus.PENDING_INSPECTION,
      lastLoanedAt: null,
    },
    {
      seq: 8,
      ownerId: student1.id,
      title: "Software Engineering: A Practitioner's Approach (9th Ed.)",
      author: "Roger S. Pressman, Bruce R. Maxim",
      isbn: "978-1259872976",
      category: "Software Engineering",
      description: "Standard textbook on agile processes, requirements, architecture, and software testing.",
      originalRetailPriceSen: 15000,
      conditionGrade: ConditionGrade.GOOD,
      approvedValueSen: 8000,
      lengthCm: 25.4,
      widthCm: 20.2,
      thicknessCm: 3.4,
      conditionNotes: "Good condition; slight wear along lower spine.",
      conditionPhotoUrl: FALLBACK_BOOK_IMAGE,
      shelfLocation: "Rack B - Shelf 2",
      status: CopyStatus.RESERVED,
      lastLoanedAt: daysAgo(45),
    },
    {
      seq: 9,
      ownerId: student2.id,
      title: "Artificial Intelligence: A Modern Approach (4th Ed.)",
      author: "Stuart Russell, Peter Norvig",
      isbn: "978-0134610993",
      category: "Artificial Intelligence",
      description: "Definitive reference on search, logic, probabilistic reasoning, and machine learning.",
      originalRetailPriceSen: 24000,
      conditionGrade: ConditionGrade.GOOD,
      approvedValueSen: 13200,
      lengthCm: 26.2,
      widthCm: 20.9,
      thicknessCm: 5.4,
      conditionNotes: "Excellent condition; hardcover intact.",
      conditionPhotoUrl: FALLBACK_BOOK_IMAGE,
      shelfLocation: "Rack A - Shelf 4",
      status: CopyStatus.ON_LOAN,
      lastLoanedAt: daysAgo(5),
    },
    {
      seq: 10,
      ownerId: student1.id,
      title: "Discrete Mathematics and Its Applications (8th Ed.)",
      author: "Kenneth H. Rosen",
      isbn: "978-1259676512",
      category: "Mathematics",
      description: "Foundational mathematics covering logic, proofs, combinatorics, and graph theory.",
      originalRetailPriceSen: 15000,
      conditionGrade: ConditionGrade.GOOD,
      approvedValueSen: 8200,
      lengthCm: 26.1,
      widthCm: 20.6,
      thicknessCm: 4.8,
      conditionNotes: "Good condition; clean text with no torn pages.",
      conditionPhotoUrl: FALLBACK_BOOK_IMAGE,
      shelfLocation: "Rack B - Shelf 3",
      status: CopyStatus.OVERDUE,
      lastLoanedAt: daysAgo(29),
    },
    {
      seq: 11,
      ownerId: student2.id,
      title: "Design Patterns: Elements of Reusable Object-Oriented Software",
      author: "Erich Gamma, Richard Helm, Ralph Johnson, John Vlissides",
      isbn: "978-0201633610",
      category: "Software Engineering",
      description: "Classic Gang of Four reference on creational, structural, and behavioral patterns.",
      originalRetailPriceSen: 14000,
      conditionGrade: ConditionGrade.FAIR,
      approvedValueSen: 5000,
      lengthCm: 24.1,
      widthCm: 19.0,
      thicknessCm: 3.1,
      conditionNotes: "Flagged under review after return with minor water staining on back edge.",
      conditionPhotoUrl: FALLBACK_BOOK_IMAGE,
      shelfLocation: "Rack B - Shelf 4",
      status: CopyStatus.UNDER_REVIEW,
      lastLoanedAt: daysAgo(18),
    },
    {
      seq: 12,
      ownerId: student3.id,
      title: "The Pragmatic Programmer (20th Anniversary Ed.)",
      author: "David Thomas, Andrew Hunt",
      isbn: "978-0135957059",
      category: "Software Engineering",
      description: "Timeless practical wisdom on software craftsmanship, debugging, and career habits.",
      originalRetailPriceSen: 11000,
      conditionGrade: ConditionGrade.GOOD,
      approvedValueSen: 6000,
      lengthCm: 23.2,
      widthCm: 18.2,
      thicknessCm: 2.6,
      conditionNotes: "Withdrawn in good condition upon owner retrieval request.",
      conditionPhotoUrl: FALLBACK_BOOK_IMAGE,
      shelfLocation: null,
      status: CopyStatus.WITHDRAWN,
      lastLoanedAt: daysAgo(62),
      ownerConsentAction: OwnerConsentAction.RETRIEVE,
      ownerConsentAt: daysAgo(10),
    },
    {
      seq: 13,
      ownerId: student1.id,
      title: "Principles of Economics (9th Ed.)",
      author: "N. Gregory Mankiw",
      isbn: "978-0357038314",
      category: "Business & Economics",
      description: "Foundational textbook on microeconomics, macroeconomics, markets, and sustainable policy.",
      originalRetailPriceSen: 15000,
      conditionGrade: ConditionGrade.GOOD,
      approvedValueSen: 8250,
      lengthCm: 25.5,
      widthCm: 20.1,
      thicknessCm: 3.8,
      conditionNotes: "Good condition; clean pages, light highlighting in Chapter 1.",
      conditionPhotoUrl: FALLBACK_BOOK_IMAGE,
      shelfLocation: "Rack C - Shelf 2",
      status: CopyStatus.AVAILABLE,
      lastLoanedAt: daysAgo(14),
    },
    {
      seq: 14,
      ownerId: student2.id,
      title: "Linear Algebra and Its Applications (6th Ed.)",
      author: "David C. Lay, Steven R. Lay, Judi J. McDonald",
      isbn: "978-0135851258",
      category: "Mathematics",
      description: "Essential applied mathematics textbook on matrices, eigenvalues, vector spaces, and data applications.",
      originalRetailPriceSen: 14000,
      conditionGrade: ConditionGrade.GOOD,
      approvedValueSen: 7700,
      lengthCm: 25.8,
      widthCm: 20.3,
      thicknessCm: 3.3,
      conditionNotes: "Good condition; crisp diagrams and intact spine.",
      conditionPhotoUrl: FALLBACK_BOOK_IMAGE,
      shelfLocation: "Rack C - Shelf 3",
      status: CopyStatus.AVAILABLE,
      lastLoanedAt: daysAgo(9),
    },
    {
      seq: 15,
      ownerId: student3.id,
      title: "Cradle to Cradle: Remaking the Way We Make Things",
      author: "William McDonough, Michael Braungart",
      isbn: "978-0865475878",
      category: "Science & Sustainability",
      description: "Classic circular economy manifesto aligned with UN SDG 12 waste prevention and sustainable design.",
      originalRetailPriceSen: 8000,
      conditionGrade: ConditionGrade.LIKE_NEW,
      approvedValueSen: 5200,
      lengthCm: 21.0,
      widthCm: 14.0,
      thicknessCm: 1.8,
      conditionNotes: "Like new; minimal reading wear, no annotations.",
      conditionPhotoUrl: FALLBACK_BOOK_IMAGE,
      shelfLocation: "Rack C - Shelf 4",
      status: CopyStatus.AVAILABLE,
      lastLoanedAt: daysAgo(7),
    },
  ];

  const createdCopies: BookCopy[] = [];
  for (const b of booksData) {
    const copy = await client.bookCopy.create({
      data: {
        copyId: generateCopyId(b.seq, 2026),
        ownerId: b.ownerId,
        title: b.title,
        author: b.author,
        isbn: b.isbn,
        category: b.category,
        description: b.description,
        originalRetailPriceSen: b.originalRetailPriceSen,
        conditionGrade: b.conditionGrade,
        approvedValueSen: b.approvedValueSen,
        lengthCm: b.lengthCm,
        widthCm: b.widthCm,
        thicknessCm: b.thicknessCm,
        conditionNotes: b.conditionNotes,
        conditionPhotoUrl: b.conditionPhotoUrl,
        shelfLocation: b.shelfLocation,
        status: b.status,
        lastLoanedAt: b.lastLoanedAt,
        ownerConsentAction: b.ownerConsentAction ?? OwnerConsentAction.NONE,
        ownerConsentAt: b.ownerConsentAt ?? null,
      },
    });
    createdCopies.push(copy);
  }

  const byCopySeq = (seq: number) => createdCopies[seq - 1];

  // 1. Historical completed loan on CBS-2026-0001
  const histReservedAt = daysAgo(35);
  const histCollectedAt = daysAgo(34);
  const histLoan = await client.loanReservation.create({
    data: {
      copyId: byCopySeq(1).id,
      borrowerId: student2.id,
      status: LoanStatus.RETURNED,
      reservedAt: histReservedAt,
      pickupDeadline: addOperatingDays(histReservedAt, PICKUP_OPERATING_DAYS),
      collectedAt: histCollectedAt,
      dueDate: addCalendarDays(histCollectedAt, LOAN_DURATION_DAYS),
      returnedAt: daysAgo(20),
      returnConditionNotes: "Returned cleanly in original condition.",
      returnConditionPhotoUrl: FALLBACK_BOOK_IMAGE,
      hasDamageDispute: false,
      isUnexcusedNoShow: false,
      matricCardVerifiedOnPickup: true,
      verifiedByAdminId: admin.id,
    },
  });
  const histDepCalc = calculateDiscountedDeposit(
    byCopySeq(1).approvedValueSen,
    student2.creditScore
  );
  await client.deposit.create({
    data: {
      loanId: histLoan.id,
      borrowerId: student2.id,
      baseValueSen: histDepCalc.baseValueSen,
      discountPercent: histDepCalc.discountPercent,
      amountSen: histDepCalc.amountSen,
      referenceId: generateDepositRef(1, new Date(2026, 10, 15)),
      status: DepositStatus.REFUNDED,
      notes: "Simulated deposit refunded after clean return inspection (Standard tier: 20% discount).",
    },
  });

  // 2. Active reservation on CBS-2026-0008
  const resReservedAt = new Date();
  const resLoan = await client.loanReservation.create({
    data: {
      copyId: byCopySeq(8).id,
      borrowerId: student2.id,
      status: LoanStatus.RESERVED,
      reservedAt: resReservedAt,
      pickupDeadline: addOperatingDays(resReservedAt, PICKUP_OPERATING_DAYS),
    },
  });
  const resDepCalc = calculateDiscountedDeposit(
    byCopySeq(8).approvedValueSen,
    student2.creditScore
  );
  await client.deposit.create({
    data: {
      loanId: resLoan.id,
      borrowerId: student2.id,
      baseValueSen: resDepCalc.baseValueSen,
      discountPercent: resDepCalc.discountPercent,
      amountSen: resDepCalc.amountSen,
      referenceId: generateDepositRef(2, new Date(2026, 11, 18)),
      status: DepositStatus.REQUIRED,
      notes: "Awaiting simulated deposit confirmation at pickup (Standard tier: 20% discount).",
    },
  });

  // 3. Active on-loan record on CBS-2026-0009
  const activeReservedAt = daysAgo(6);
  const activeCollectedAt = daysAgo(5);
  const activeLoan = await client.loanReservation.create({
    data: {
      copyId: byCopySeq(9).id,
      borrowerId: student1.id,
      status: LoanStatus.ON_LOAN,
      reservedAt: activeReservedAt,
      pickupDeadline: addOperatingDays(activeReservedAt, PICKUP_OPERATING_DAYS),
      collectedAt: activeCollectedAt,
      dueDate: addCalendarDays(activeCollectedAt, LOAN_DURATION_DAYS),
      matricCardVerifiedOnPickup: true,
      verifiedByAdminId: admin.id,
    },
  });
  const activeDepCalc = calculateDiscountedDeposit(
    byCopySeq(9).approvedValueSen,
    student1.creditScore
  );
  await client.deposit.create({
    data: {
      loanId: activeLoan.id,
      borrowerId: student1.id,
      baseValueSen: activeDepCalc.baseValueSen,
      discountPercent: activeDepCalc.discountPercent,
      amountSen: activeDepCalc.amountSen,
      referenceId: generateDepositRef(3, new Date(2026, 11, 14)),
      status: DepositStatus.CONFIRMED,
      notes: "Simulated deposit held during 14-day loan (Trusted tier: 40% discount; full liability RM 132.00).",
    },
  });

  // 4. Overdue by 15 days on CBS-2026-0010
  const overdueReservedAt = daysAgo(30);
  const overdueCollectedAt = daysAgo(29);
  const overdueLoan = await client.loanReservation.create({
    data: {
      copyId: byCopySeq(10).id,
      borrowerId: student3.id,
      status: LoanStatus.OVERDUE,
      reservedAt: overdueReservedAt,
      pickupDeadline: addOperatingDays(overdueReservedAt, PICKUP_OPERATING_DAYS),
      collectedAt: overdueCollectedAt,
      dueDate: addCalendarDays(overdueCollectedAt, LOAN_DURATION_DAYS),
      matricCardVerifiedOnPickup: true,
      verifiedByAdminId: admin.id,
    },
  });
  const overdueDepCalc = calculateDiscountedDeposit(
    byCopySeq(10).approvedValueSen,
    student3.creditScore
  );
  await client.deposit.create({
    data: {
      loanId: overdueLoan.id,
      borrowerId: student3.id,
      baseValueSen: overdueDepCalc.baseValueSen,
      discountPercent: overdueDepCalc.discountPercent,
      amountSen: overdueDepCalc.amountSen,
      referenceId: generateDepositRef(4, new Date(2026, 10, 20)),
      status: DepositStatus.CONFIRMED,
      notes: "Deposit held pending overdue escalation review (High Risk tier: 0% discount).",
    },
  });

  // 5. Returned with damage dispute on CBS-2026-0011
  const dispReservedAt = daysAgo(20);
  const dispCollectedAt = daysAgo(18);
  const dispLoan = await client.loanReservation.create({
    data: {
      copyId: byCopySeq(11).id,
      borrowerId: student1.id,
      status: LoanStatus.RETURNED,
      reservedAt: dispReservedAt,
      pickupDeadline: addOperatingDays(dispReservedAt, PICKUP_OPERATING_DAYS),
      collectedAt: dispCollectedAt,
      dueDate: addCalendarDays(dispCollectedAt, LOAN_DURATION_DAYS),
      returnedAt: daysAgo(4),
      returnConditionNotes: "Minor water staining noticed on bottom edge of final 15 pages; flagged for damage review.",
      returnConditionPhotoUrl: FALLBACK_BOOK_IMAGE,
      hasDamageDispute: true,
      matricCardVerifiedOnPickup: true,
      verifiedByAdminId: admin.id,
    },
  });
  const dispDepCalc = calculateDiscountedDeposit(
    byCopySeq(11).approvedValueSen,
    student1.creditScore
  );
  await client.deposit.create({
    data: {
      loanId: dispLoan.id,
      borrowerId: student1.id,
      baseValueSen: dispDepCalc.baseValueSen,
      discountPercent: dispDepCalc.discountPercent,
      amountSen: dispDepCalc.amountSen,
      referenceId: generateDepositRef(5, new Date(2026, 11, 1)),
      status: DepositStatus.REFUND_PENDING,
      notes: "Deposit refund paused pending damage dispute resolution (Trusted tier: 40% discount; full liability RM 50.00).",
    },
  });

  const appeal = await client.appeal.create({
    data: {
      userId: student3.id,
      reason: "Missed the previous pickup window due to a verified clinic appointment at Pusat Sejahtera USM. Requesting removal of the unexcused no-show mark.",
      status: AppealStatus.PENDING,
    },
  });

  await client.notification.createMany({
    data: [
      {
        userId: student3.id,
        type: NotificationType.OVERDUE_ALERT,
        title: "Overdue Loan — 15 Days Past Due",
        message: "Discrete Mathematics and Its Applications (CBS-2026-0010) is 15 days overdue. Please return it to the collection point immediately to avoid escalation.",
        isRead: false,
      },
      {
        userId: student1.id,
        type: NotificationType.REMINDER_3D,
        title: "Upcoming Loan Due Date",
        message: "Your loan for Artificial Intelligence: A Modern Approach (CBS-2026-0009) cannot be renewed in v1. Please plan to return it on or before the due date.",
        isRead: false,
      },
      {
        userId: student2.id,
        type: NotificationType.IDLE_NOTICE,
        title: "90-Day Idle Stock Candidate",
        message: "Operating System Concepts (CBS-2026-0004) has not been loaned for 95 days and is eligible for owner consent review (Renew Storage, Retrieve, or Donate).",
        isRead: false,
      },
      {
        userId: student2.id,
        type: NotificationType.SYSTEM,
        title: "Reservation Confirmed — 2 Operating Days Pickup",
        message: "Software Engineering: A Practitioner's Approach (CBS-2026-0008) is reserved for you. Please complete pickup and simulated deposit confirmation within 2 operating days.",
        isRead: true,
      },
      {
        userId: admin.id,
        type: NotificationType.SYSTEM,
        title: "2 Submissions Awaiting Inspection",
        message: "CBS-2026-0006 and CBS-2026-0007 are queued for physical condition inspection and shelf assignment.",
        isRead: false,
      },
    ],
  });

  await auditLog(
    {
      actorId: admin.id,
      actionType: "SYSTEM_SEED",
      entityType: "System",
      entityId: "campus-book-share",
      summary: "Initialized CampusBookShare demo dataset with 4 users and 12 book copies across all 7 statuses.",
    },
    client
  );
  await auditLog(
    {
      actorId: student1.id,
      actionType: "COPY_SUBMITTED",
      entityType: "BookCopy",
      entityId: byCopySeq(6).id,
      summary: `Submitted ${byCopySeq(6).copyId} (Computer Networking) pending inspection (${formatRM(byCopySeq(6).approvedValueSen)}).`,
    },
    client
  );
  await auditLog(
    {
      actorId: student2.id,
      actionType: "RESERVATION_CREATED",
      entityType: "LoanReservation",
      entityId: resLoan.id,
      summary: `Reserved ${byCopySeq(8).copyId} with required simulated deposit ${formatRM(byCopySeq(8).approvedValueSen)}.`,
    },
    client
  );
  await auditLog(
    {
      actorId: student1.id,
      actionType: "LOAN_COLLECTED",
      entityType: "LoanReservation",
      entityId: activeLoan.id,
      summary: `Collected ${byCopySeq(9).copyId}; deposit DEP-202612-0003 (${formatRM(byCopySeq(9).approvedValueSen)}) confirmed.`,
    },
    client
  );
  await auditLog(
    {
      actorId: admin.id,
      actionType: "LOAN_MARKED_OVERDUE",
      entityType: "LoanReservation",
      entityId: overdueLoan.id,
      summary: `Marked ${byCopySeq(10).copyId} overdue (15 days past due); ready for escalation.`,
    },
    client
  );
  await auditLog(
    {
      actorId: admin.id,
      actionType: "DAMAGE_DISPUTE_FLAGGED",
      entityType: "BookCopy",
      entityId: byCopySeq(11).id,
      summary: `Moved ${byCopySeq(11).copyId} to UNDER_REVIEW after return water staining; deposit refund paused.`,
    },
    client
  );
  await auditLog(
    {
      actorId: student3.id,
      actionType: "APPEAL_SUBMITTED",
      entityType: "Appeal",
      entityId: appeal.id,
      summary: "Student 161003 submitted an appeal for a prior unexcused no-show mark.",
    },
    client
  );
  await auditLog(
    {
      actorId: student3.id,
      actionType: "COPY_WITHDRAWN",
      entityType: "BookCopy",
      entityId: byCopySeq(12).id,
      summary: `Withdrew ${byCopySeq(12).copyId} following owner RETRIEVE consent action.`,
    },
    client
  );

  // Seed 2 realistic privacy-preserving in-app message threads
  const thread1 = await client.messageThread.create({
    data: {
      bookCopyId: byCopySeq(1).id,
      participantAId: student2.id,
      participantBId: student1.id,
      subject: `Edition & Highlighting Inquiry — ${byCopySeq(1).copyId}`,
    },
  });
  await client.directMessage.createMany({
    data: [
      {
        threadId: thread1.id,
        senderId: student2.id,
        body: "Hi Aiman! Just wanted to ask about your Introduction to Algorithms (3rd Ed.) — are the pencil notes in Chapter 3 light enough to read clearly?",
        isRead: true,
        createdAt: daysAgo(2),
      },
      {
        threadId: thread1.id,
        senderId: student1.id,
        body: "Hey Wei Jie! Yes, they're very faint margin notes on two graph examples. All diagrams and exercises are clean.",
        isRead: true,
        createdAt: daysAgo(1),
      },
      {
        threadId: thread1.id,
        senderId: student2.id,
        body: "Thanks so much! Also confirming it's the global paperback edition with the problem sets intact?",
        isRead: false,
      },
    ],
  });

  const thread2 = await client.messageThread.create({
    data: {
      bookCopyId: byCopySeq(8).id,
      loanId: resLoan.id,
      participantAId: student2.id,
      participantBId: admin.id,
      subject: `Pickup Hours Inquiry — ${byCopySeq(8).copyId}`,
    },
  });
  await client.directMessage.createMany({
    data: [
      {
        threadId: thread2.id,
        senderId: student2.id,
        body: "Hello Dr. Nurul, I reserved Software Engineering (CBS-2026-0008). Can I pick it up at the collection point tomorrow afternoon around 2:30 PM?",
        isRead: true,
        createdAt: daysAgo(1),
      },
      {
        threadId: thread2.id,
        senderId: admin.id,
        body: "Hi Wei Jie, yes! The Campus Collection Point is open 9:00 AM–5:00 PM on weekdays. Please bring your matric card and simulated Deposit Ref DEP-202612-0002.",
        isRead: false,
      },
    ],
  });

  await client.emailOutbox.createMany({
    data: [
      {
        userId: student1.id,
        loanId: activeLoan.id,
        toEmail: student1.email,
        type: EmailOutboxType.REMINDER_3D,
        subject: `[CampusBookShare] Reminder: Return "${byCopySeq(9).title}" (${byCopySeq(9).copyId}) Soon`,
        bodyText: [
          `Hello ${student1.name},`,
          "",
          `This is a friendly reminder from CampusBookShare regarding your borrowed textbook:`,
          `- Book Title: ${byCopySeq(9).title}`,
          `- Copy ID: ${byCopySeq(9).copyId}`,
          `- Due Date: ${activeLoan.dueDate ? activeLoan.dueDate.toISOString().slice(0, 10) : "See /my-loans"}`,
          "",
          `Please return the book to the Campus Collection Point (weekdays 9:00 AM – 5:00 PM).`,
          `Note: Renewals are not available in v1.`,
          `Credit Score Note: Clean on-time returns earn +10 credit score; overdue returns incur -20 credit score.`,
          "",
          `Thank you for supporting UN SDG 12.5 sustainable book sharing!`,
        ].join("\n"),
        deliveryMode: EmailDeliveryMode.SIMULATED_OUTBOX,
        status: EmailDeliveryStatus.SIMULATED,
        createdAt: daysAgo(1),
      },
      {
        userId: student3.id,
        loanId: overdueLoan.id,
        toEmail: student3.email,
        type: EmailOutboxType.OVERDUE_ALERT,
        subject: `[CampusBookShare] URGENT: Overdue Book (${byCopySeq(10).copyId}) — 15 Days Past Due`,
        bodyText: [
          `Hello ${student3.name},`,
          "",
          `Your borrowed textbook is now overdue and requires immediate return:`,
          `- Book Title: ${byCopySeq(10).title}`,
          `- Copy ID: ${byCopySeq(10).copyId}`,
          `- Due Date: ${overdueLoan.dueDate ? overdueLoan.dueDate.toISOString().slice(0, 10) : "Past Due"}`,
          `- Days Overdue: 15 day(s)`,
          "",
          `Please return this copy to the Campus Collection Point immediately (weekdays 9:00 AM – 5:00 PM).`,
          `Credit Score Warning: Overdue returns incur -20 credit score, and loans >= 14 days overdue may be escalated (-20 credit score) and placed on the restricted borrowing list.`,
          "",
          `Note: Renewals are not available in v1.`,
        ].join("\n"),
        deliveryMode: EmailDeliveryMode.SIMULATED_OUTBOX,
        status: EmailDeliveryStatus.SIMULATED,
        createdAt: daysAgo(1),
      },
    ],
  });

  const summary: SeedSummary = {
    users: await client.user.count(),
    bookCopies: await client.bookCopy.count(),
    loans: await client.loanReservation.count(),
    deposits: await client.deposit.count(),
    appeals: await client.appeal.count(),
    notifications: await client.notification.count(),
    emailOutbox: await client.emailOutbox.count(),
    auditLogs: await client.auditLog.count(),
    messageThreads: await client.messageThread.count(),
    directMessages: await client.directMessage.count(),
  };

  return { adminId: admin.id, summary };
}

export const resetAndSeedDatabase = seedDemoDatabase;
