-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "matricNo" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'STUDENT',
    "noShowCount60d" INTEGER NOT NULL DEFAULT 0,
    "restrictedUntil" DATETIME,
    "isRestrictedList" BOOLEAN NOT NULL DEFAULT false,
    "restrictionReason" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Appeal" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "adminNotes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" DATETIME,
    CONSTRAINT "Appeal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "BookCopy" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "copyId" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "author" TEXT NOT NULL,
    "isbn" TEXT,
    "category" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "approvedValueSen" INTEGER NOT NULL,
    "lengthCm" REAL NOT NULL,
    "widthCm" REAL NOT NULL,
    "thicknessCm" REAL NOT NULL,
    "conditionNotes" TEXT NOT NULL,
    "conditionPhotoUrl" TEXT,
    "shelfLocation" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING_INSPECTION',
    "lastLoanedAt" DATETIME,
    "idleFlaggedAt" DATETIME,
    "idleNoticeDeadline" DATETIME,
    "ownerConsentAction" TEXT NOT NULL DEFAULT 'NONE',
    "ownerConsentAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "BookCopy_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "LoanReservation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "copyId" TEXT NOT NULL,
    "borrowerId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'RESERVED',
    "reservedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "pickupDeadline" DATETIME NOT NULL,
    "collectedAt" DATETIME,
    "dueDate" DATETIME,
    "returnedAt" DATETIME,
    "returnConditionNotes" TEXT,
    "returnConditionPhotoUrl" TEXT,
    "hasDamageDispute" BOOLEAN NOT NULL DEFAULT false,
    "isUnexcusedNoShow" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "LoanReservation_copyId_fkey" FOREIGN KEY ("copyId") REFERENCES "BookCopy" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "LoanReservation_borrowerId_fkey" FOREIGN KEY ("borrowerId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Deposit" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "loanId" TEXT NOT NULL,
    "borrowerId" TEXT NOT NULL,
    "amountSen" INTEGER NOT NULL,
    "referenceId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'REQUIRED',
    "notes" TEXT,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Deposit_loanId_fkey" FOREIGN KEY ("loanId") REFERENCES "LoanReservation" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Deposit_borrowerId_fkey" FOREIGN KEY ("borrowerId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "actorId" TEXT,
    "actionType" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "User_matricNo_key" ON "User"("matricNo");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "Appeal_userId_idx" ON "Appeal"("userId");

-- CreateIndex
CREATE INDEX "Appeal_status_idx" ON "Appeal"("status");

-- CreateIndex
CREATE UNIQUE INDEX "BookCopy_copyId_key" ON "BookCopy"("copyId");

-- CreateIndex
CREATE INDEX "BookCopy_status_idx" ON "BookCopy"("status");

-- CreateIndex
CREATE INDEX "BookCopy_ownerId_idx" ON "BookCopy"("ownerId");

-- CreateIndex
CREATE INDEX "BookCopy_category_idx" ON "BookCopy"("category");

-- CreateIndex
CREATE INDEX "LoanReservation_copyId_idx" ON "LoanReservation"("copyId");

-- CreateIndex
CREATE INDEX "LoanReservation_borrowerId_idx" ON "LoanReservation"("borrowerId");

-- CreateIndex
CREATE INDEX "LoanReservation_status_idx" ON "LoanReservation"("status");

-- CreateIndex
CREATE UNIQUE INDEX "Deposit_loanId_key" ON "Deposit"("loanId");

-- CreateIndex
CREATE UNIQUE INDEX "Deposit_referenceId_key" ON "Deposit"("referenceId");

-- CreateIndex
CREATE INDEX "Deposit_borrowerId_idx" ON "Deposit"("borrowerId");

-- CreateIndex
CREATE INDEX "Deposit_status_idx" ON "Deposit"("status");

-- CreateIndex
CREATE INDEX "Notification_userId_isRead_idx" ON "Notification"("userId", "isRead");

-- CreateIndex
CREATE INDEX "AuditLog_entityType_entityId_idx" ON "AuditLog"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");
