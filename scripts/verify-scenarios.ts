import { spawn } from "node:child_process";
import { unlink } from "node:fs/promises";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { resetAndSeedDatabase } from "../src/lib/seed-data";
import { formatRM } from "../src/lib/format";

const PORT = 3055;
const BASE = `http://127.0.0.1:${PORT}`;
const prisma = new PrismaClient();

interface HttpResult {
  status: number;
  text: string;
  json: Record<string, unknown> | null;
  cookie: string;
}

interface ScenarioOutcome {
  id: number;
  title: string;
  passed: boolean;
  detail: string;
}

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(msg);
  }
}

function extractCookie(res: Response): string {
  const cookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  for (const c of cookies) {
    if (c.startsWith("cbs_session=")) return c.split(";")[0];
  }
  const single = res.headers.get("set-cookie");
  const match = single?.match(/cbs_session=[^;]+/);
  return match ? match[0] : "";
}

async function http(
  urlPath: string,
  options: {
    method?: string;
    cookie?: string;
    jsonBody?: Record<string, unknown>;
    formData?: FormData;
  } = {}
): Promise<HttpResult> {
  const headers: Record<string, string> = {};
  if (options.cookie) headers.cookie = options.cookie;

  let body: BodyInit | undefined;
  if (options.jsonBody !== undefined) {
    headers["content-type"] = "application/json";
    body = JSON.stringify(options.jsonBody);
  } else if (options.formData !== undefined) {
    body = options.formData;
  }

  const res = await fetch(`${BASE}${urlPath}`, {
    method: options.method ?? "GET",
    headers,
    body,
    redirect: "manual",
  });
  const text = await res.text();
  let json: Record<string, unknown> | null = null;
  try {
    json = JSON.parse(text) as Record<string, unknown>;
  } catch {
    json = null;
  }
  return { status: res.status, text, json, cookie: extractCookie(res) };
}

async function waitForServer(): Promise<void> {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`${BASE}/api/health`);
      if (r.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("Next.js test server did not respond in time.");
}

async function login(email: string, password: string): Promise<string> {
  const res = await http("/api/auth/login", {
    method: "POST",
    jsonBody: { email, password },
  });
  assert(res.status === 200 && res.cookie.length > 0, `Login failed for ${email}`);
  return res.cookie;
}

// Minimal valid 1x1 PNG buffer for real upload testing
const TINY_PNG_BYTES = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64"
);

async function runAllScenarios(): Promise<void> {
  const outcomes: ScenarioOutcome[] = [];
  const uploadedFilesToClean: string[] = [];

  const runScenario = async (
    id: number,
    title: string,
    fn: () => Promise<string>
  ) => {
    try {
      const detail = await fn();
      outcomes.push({ id, title, passed: true, detail });
      console.log(`PASS [${id}/11] ${title} — ${detail}`);
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      outcomes.push({ id, title, passed: false, detail: msg });
      console.error(`FAIL [${id}/11] ${title} — ${msg}`);
    }
  };

  // Start from clean seed
  await resetAndSeedDatabase(prisma);
  const adminCookie = await login("admin@usm.my", "admin123");
  const s1Cookie = await login("student1@student.usm.my", "student123");
  const s2Cookie = await login("student2@student.usm.my", "student123");
  const s3Cookie = await login("student3@student.usm.my", "student123");

  // Scenario 1: Two-slot enforcement (3rd reservation rejected)
  await runScenario(1, "Two-slot enforcement (3rd reservation rejected)", async () => {
    const r2 = await http("/api/loans/reserve", {
      method: "POST",
      cookie: s1Cookie,
      jsonBody: { bookCopyId: "CBS-2026-0002" },
    });
    assert(r2.status === 201, `2nd slot reservation failed: ${r2.status} ${r2.text}`);

    const r3 = await http("/api/loans/reserve", {
      method: "POST",
      cookie: s1Cookie,
      jsonBody: { bookCopyId: "CBS-2026-0005" },
    });
    assert(r3.status === 400, `Expected 400 on 3rd reservation, got ${r3.status}`);
    const reasons = (r3.json?.reasons as { code: string }[] | undefined) ?? [];
    assert(
      reasons.some((r) => r.code === "SLOTS_FULL"),
      `Expected SLOTS_FULL reason, got ${JSON.stringify(reasons)}`
    );

    const copy5 = await prisma.bookCopy.findUnique({ where: { copyId: "CBS-2026-0005" } });
    assert(copy5?.status === "AVAILABLE", "Rejected 3rd copy should remain AVAILABLE");
    return "2nd reservation allowed (2/2); 3rd rejected with SLOTS_FULL";
  });

  // Scenario 2: Collection expiry & 2-no-show 7-day restriction after admin review
  await runScenario(
    2,
    "Collection expiry & 2-no-show 7-day restriction after admin review",
    async () => {
      await resetAndSeedDatabase(prisma);
      const adm = await login("admin@usm.my", "admin123");
      const st2 = await login("student2@student.usm.my", "student123");
      const user2 = await prisma.user.findUniqueOrThrow({
        where: { email: "student2@student.usm.my" },
      });

      // 1st no-show via CBS-2026-0008 (seeded RESERVED for student2)
      const loan1 = await prisma.loanReservation.findFirstOrThrow({
        where: { borrowerId: user2.id, status: "RESERVED" },
      });
      const t1 = await http("/api/admin/demo/simulate-pickup-timeout", {
        method: "POST",
        cookie: adm,
        jsonBody: { loanId: loan1.id },
      });
      assert(t1.status === 200, `Timeout sim #1 failed: ${t1.text}`);
      const e1 = await http("/api/admin/circulation/expire-uncollected", {
        method: "POST",
        cookie: adm,
      });
      assert(e1.status === 200 && Number(e1.json?.expiredCount) === 1, "Expiry #1 count mismatch");

      const after1 = await prisma.user.findUniqueOrThrow({ where: { id: user2.id } });
      assert(after1.noShowCount60d === 1, `Expected 1 no-show, got ${after1.noShowCount60d}`);
      assert(after1.creditScore === 85, `Expected Student 2 score 85 (-15) after 1st no-show, got ${after1.creditScore}`);

      // Cannot apply 7d restriction after only 1 no-show
      const premature = await http(`/api/admin/users/${user2.id}/restriction`, {
        method: "PATCH",
        cookie: adm,
        jsonBody: { action: "APPLY_7D_RESTRICTION", reason: "Testing premature block" },
      });
      assert(premature.status === 400, "7-day restriction must require >= 2 no-shows");

      // 2nd no-show: student2 reserves CBS-2026-0001, timeout, expire
      const res2 = await http("/api/loans/reserve", {
        method: "POST",
        cookie: st2,
        jsonBody: { bookCopyId: "CBS-2026-0001" },
      });
      assert(res2.status === 201, `2nd reserve failed: ${res2.text}`);
      const loan2Id = (res2.json?.loan as { id: string }).id;
      await http("/api/admin/demo/simulate-pickup-timeout", {
        method: "POST",
        cookie: adm,
        jsonBody: { loanId: loan2Id },
      });
      const e2 = await http("/api/admin/circulation/expire-uncollected", {
        method: "POST",
        cookie: adm,
      });
      assert(e2.status === 200 && Number(e2.json?.expiredCount) === 1, "Expiry #2 failed");

      const after2 = await prisma.user.findUniqueOrThrow({ where: { id: user2.id } });
      assert(after2.noShowCount60d === 2, `Expected 2 no-shows, got ${after2.noShowCount60d}`);
      assert(after2.creditScore === 70, `Expected Student 2 score 70 (-15) after 2nd no-show, got ${after2.creditScore}`);

      // Admin applies 7-day restriction after review
      const restrict = await http(`/api/admin/users/${user2.id}/restriction`, {
        method: "PATCH",
        cookie: adm,
        jsonBody: { action: "APPLY_7D_RESTRICTION", reason: "2 unexcused no-shows reviewed" },
      });
      assert(restrict.status === 200, `Apply 7d restriction failed: ${restrict.text}`);

      // Verify student2 is now blocked from borrowing with TEMPORARY_RESTRICTION
      const blocked = await http("/api/loans/reserve", {
        method: "POST",
        cookie: st2,
        jsonBody: { bookCopyId: "CBS-2026-0003" },
      });
      assert(blocked.status === 400, "Restricted student2 should be blocked");
      const reasons = (blocked.json?.reasons as { code: string }[] | undefined) ?? [];
      assert(
        reasons.some((r) => r.code === "TEMPORARY_RESTRICTION"),
        `Expected TEMPORARY_RESTRICTION, got ${JSON.stringify(reasons)}`
      );
      return "2 expired holds -> noShowCount60d=2, credit 100->85->70 -> 7d restriction applied -> reserve blocked";
    }
  );

  // Scenario 3: Overdue reservation block & 14-day escalation
  await runScenario(3, "Overdue reservation block & 14-day escalation", async () => {
    await resetAndSeedDatabase(prisma);
    const adm = await login("admin@usm.my", "admin123");
    const st1 = await login("student1@student.usm.my", "student123");
    const st3 = await login("student3@student.usm.my", "student123");

    // Seeded student3 already has 15d overdue loan CBS-2026-0010
    const block3 = await http("/api/loans/reserve", {
      method: "POST",
      cookie: st3,
      jsonBody: { bookCopyId: "CBS-2026-0002" },
    });
    assert(block3.status === 400, "Overdue student3 should be blocked");
    const reasons3 = (block3.json?.reasons as { code: string }[] | undefined) ?? [];
    assert(reasons3.some((r) => r.code === "OVERDUE_LOAN"), "Expected OVERDUE_LOAN block");

    // Also test Demo Simulate Overdue (+15d) on student1's ON_LOAN CBS-2026-0009
    const loan9 = await prisma.loanReservation.findFirstOrThrow({
      where: { bookCopy: { copyId: "CBS-2026-0009" }, status: "ON_LOAN" },
    });
    const simOverdue = await http("/api/admin/demo/simulate-overdue", {
      method: "POST",
      cookie: adm,
      jsonBody: { loanId: loan9.id },
    });
    assert(simOverdue.status === 200, `Simulate overdue failed: ${simOverdue.text}`);

    const block1 = await http("/api/loans/reserve", {
      method: "POST",
      cookie: st1,
      jsonBody: { bookCopyId: "CBS-2026-0002" },
    });
    assert(block1.status === 400, "Newly overdue student1 should be blocked");

    // Reminder sweep generates OVERDUE_ALERT
    const sweep = await http("/api/admin/notifications/reminder-sweep", {
      method: "POST",
      cookie: adm,
    });
    assert(sweep.status === 200 && Number(sweep.json?.overdueAlertCount) >= 1, "Sweep missed overdue alerts");

    // Escalate 15d overdue CBS-2026-0010 -> ESCALATED + isRestrictedList=true
    const loan10 = await prisma.loanReservation.findFirstOrThrow({
      where: { bookCopy: { copyId: "CBS-2026-0010" } },
    });
    const esc = await http(`/api/admin/circulation/${loan10.id}/escalate`, {
      method: "POST",
      cookie: adm,
      jsonBody: { addToRestrictedList: true },
    });
    assert(esc.status === 200, `Escalation failed: ${esc.text}`);

    const updatedLoan10 = await prisma.loanReservation.findUniqueOrThrow({ where: { id: loan10.id } });
    const updatedUser3 = await prisma.user.findUniqueOrThrow({ where: { email: "student3@student.usm.my" } });
    assert(updatedLoan10.status === "ESCALATED", "Loan status should be ESCALATED");
    assert(updatedUser3.isRestrictedList === true, "Student 3 should be added to restricted list");
    assert(updatedUser3.creditScore === 35, `Expected Student 3 score 35 (55-20) after escalation, got ${updatedUser3.creditScore}`);
    return "Overdue blocks reserve, reminder sweep runs, 14d+ loan escalated (-20 credit) & restricted";
  });

  // Scenario 4: Deposit integrity (with Trusted 40% discount & +10 clean return credit)
  await runScenario(
    4,
    "Deposit integrity (tiered discount, RM XX.XX format, Ref ID, +10 return)",
    async () => {
      await resetAndSeedDatabase(prisma);
      const adm = await login("admin@usm.my", "admin123");
      const st1 = await login("student1@student.usm.my", "student123");

      const copy2 = await prisma.bookCopy.findUniqueOrThrow({ where: { copyId: "CBS-2026-0002" } });
      const res = await http("/api/loans/reserve", {
        method: "POST",
        cookie: st1,
        jsonBody: { bookCopyId: copy2.id },
      });
      assert(res.status === 201, `Reserve failed: ${res.text}`);
      const dep = res.json?.deposit as {
        id: string;
        baseValueSen: number;
        discountPercent: number;
        amountSen: number;
        referenceId: string;
        status: string;
      };
      const loan = res.json?.loan as { id: string };

      const expectedAmount = Math.round((copy2.approvedValueSen * 60) / 100);
      assert(dep.baseValueSen === copy2.approvedValueSen, "Deposit baseValueSen mismatch");
      assert(dep.discountPercent === 40, `Expected Trusted 40% discount, got ${dep.discountPercent}`);
      assert(dep.amountSen === expectedAmount, `Deposit amountSen mismatch: expected ${expectedAmount}, got ${dep.amountSen}`);
      assert(/^RM \d+\.\d{2}$/.test(formatRM(dep.amountSen)), "formatRM format invalid");
      assert(/^DEP-\d{6}-[A-Z0-9]{4,}$/.test(dep.referenceId), `Bad Ref ID: ${dep.referenceId}`);
      assert(dep.status === "REQUIRED", "Initial deposit must be REQUIRED");

      // Collect -> CONFIRMED, Return OK -> REFUND_PENDING (+10 credit), Process Refund -> REFUNDED
      const col = await http(`/api/admin/circulation/${loan.id}/collect`, {
        method: "POST",
        cookie: adm,
        jsonBody: {
          verifiedCopyId: copy2.copyId,
          verifiedMatricNo: "161001",
          matricCardVerifiedOnPickup: true,
        },
      });
      assert(col.status === 200 && (col.json?.deposit as { status: string }).status === "CONFIRMED", "Deposit should be CONFIRMED");

      const ret = await http(`/api/admin/circulation/${loan.id}/return`, {
        method: "POST",
        cookie: adm,
        jsonBody: { outcome: "OK", returnConditionNotes: "Returned clean." },
      });
      assert(ret.status === 200 && (ret.json?.deposit as { status: string }).status === "REFUND_PENDING", "Deposit should be REFUND_PENDING");

      const s1After = await prisma.user.findUniqueOrThrow({ where: { email: "student1@student.usm.my" } });
      assert(s1After.creditScore === 140, `Expected Student 1 score 140 (130+10) after clean return, got ${s1After.creditScore}`);

      const ref = await http(`/api/admin/deposits/${dep.id}`, {
        method: "PATCH",
        cookie: adm,
        jsonBody: { action: "PROCESS_REFUND" },
      });
      assert(ref.status === 200 && (ref.json?.deposit as { status: string }).status === "REFUNDED", "Deposit should be REFUNDED");

      const page = await http("/admin/deposits", { cookie: adm });
      assert(
        page.status === 200 &&
          page.text.includes("Simulated Deposit Ledger — Reference IDs only; no live payment gateway or real funds."),
        "Deposit ledger disclaimer missing"
      );
      return `${dep.referenceId} (base ${formatRM(dep.baseValueSen)}, -40% -> ${formatRM(dep.amountSen)}) + clean return credit 130->140`;
    }
  );

  // Scenario 5: Return condition photo dispute -> UNDER_REVIEW + DISPUTED_SETTLED
  await runScenario(
    5,
    "Return condition photo dispute -> UNDER_REVIEW + DISPUTED_SETTLED",
    async () => {
      const adm = await login("admin@usm.my", "admin123");
      const form = new FormData();
      const pngBlob = new Blob([TINY_PNG_BYTES], { type: "image/png" });
      form.append("file", pngBlob, "dispute-test.png");

      const upload = await http("/api/uploads", { method: "POST", formData: form });
      assert(upload.status === 201 && typeof upload.json?.url === "string", `Upload failed: ${upload.text}`);
      const photoUrl = upload.json!.url as string;
      uploadedFilesToClean.push(path.join(process.cwd(), "public", photoUrl.replace(/^\//, "")));

      const loan9 = await prisma.loanReservation.findFirstOrThrow({
        where: { bookCopy: { copyId: "CBS-2026-0009" }, status: "ON_LOAN" },
      });
      const ret = await http(`/api/admin/circulation/${loan9.id}/return`, {
        method: "POST",
        cookie: adm,
        jsonBody: {
          outcome: "DAMAGED_DISPUTED",
          returnConditionNotes: "Cover creased and minor water mark on corner.",
          returnConditionPhotoUrl: photoUrl,
        },
      });
      assert(ret.status === 200, `Dispute return failed: ${ret.text}`);

      const checkLoan = await prisma.loanReservation.findUniqueOrThrow({
        where: { id: loan9.id },
        include: { bookCopy: true, deposit: true },
      });
      assert(checkLoan.hasDamageDispute === true, "hasDamageDispute should be true");
      assert(checkLoan.returnConditionPhotoUrl === photoUrl, "Uploaded return photo URL not stored");
      assert(checkLoan.bookCopy.status === "UNDER_REVIEW", "Copy should be UNDER_REVIEW");
      assert(checkLoan.deposit?.status === "DISPUTED_SETTLED", "Deposit should be DISPUTED_SETTLED");

      const logs = await prisma.auditLog.count({
        where: { actionType: "LOAN_RETURNED_DISPUTED", entityId: loan9.id },
      });
      assert(logs >= 1, "Dispute audit log entry missing");
      const s1AfterDispute = await prisma.user.findUniqueOrThrow({ where: { email: "student1@student.usm.my" } });
      assert(s1AfterDispute.creditScore === 110, `Expected Student 1 score 110 (140-30) after dispute, got ${s1AfterDispute.creditScore}`);
      return `Photo uploaded (${photoUrl}) -> UNDER_REVIEW + DISPUTED_SETTLED + credit 140->110`;
    }
  );

  // Scenario 6: 90-day idle-stock review -> owner consent required before WITHDRAWN
  await runScenario(
    6,
    "90-day idle-stock review -> owner consent required before WITHDRAWN",
    async () => {
      await resetAndSeedDatabase(prisma);
      const adm = await login("admin@usm.my", "admin123");
      const st2 = await login("student2@student.usm.my", "student123");

      const copy2 = await prisma.bookCopy.findUniqueOrThrow({ where: { copyId: "CBS-2026-0002" } });
      const simIdle = await http("/api/admin/demo/simulate-idle", {
        method: "POST",
        cookie: adm,
        jsonBody: { bookCopyId: copy2.id },
      });
      assert(simIdle.status === 200, `Simulate idle failed: ${simIdle.text}`);

      // Automatic disposal / withdrawal WITHOUT owner consent MUST be rejected (400)
      const prematureWithdraw = await http(`/api/admin/idle-stock/${copy2.id}/withdraw`, {
        method: "POST",
        cookie: adm,
      });
      assert(prematureWithdraw.status === 400, "Withdraw without consent must return 400");

      // Flag idle & notify owner (14-day window)
      const flag = await http(`/api/admin/idle-stock/${copy2.id}/flag`, {
        method: "POST",
        cookie: adm,
      });
      assert(flag.status === 200, `Flag idle failed: ${flag.text}`);

      const notice = await prisma.notification.findFirst({
        where: { userId: copy2.ownerId, type: "IDLE_NOTICE", title: { contains: copy2.copyId } },
      });
      assert(Boolean(notice), "IDLE_NOTICE notification was not created for owner");

      // Owner records RETRIEVE consent -> WITHDRAWN & shelf freed
      const consent = await http(`/api/my-books/${copy2.id}/consent`, {
        method: "POST",
        cookie: st2,
        jsonBody: { action: "RETRIEVE" },
      });
      assert(consent.status === 200, `Owner consent failed: ${consent.text}`);

      const finalCopy = await prisma.bookCopy.findUniqueOrThrow({ where: { id: copy2.id } });
      assert(finalCopy.status === "WITHDRAWN", "Copy should be WITHDRAWN after consent");
      assert(finalCopy.shelfLocation === null, "Shelf location should be released (null)");
      assert(finalCopy.ownerConsentAction === "RETRIEVE", "Consent action should be RETRIEVE");
      return "No-consent withdraw blocked (400); flagged 14d; owner RETRIEVE -> WITHDRAWN & shelf freed";
    }
  );

  // Scenario 7: Retail-price-capped condition valuation & +15 approval credit
  await runScenario(
    7,
    "Retail-price-capped condition valuation & +15 book approval credit",
    async () => {
      await resetAndSeedDatabase(prisma);
      const adm = await login("admin@usm.my", "admin123");
      const st1 = await login("student1@student.usm.my", "student123");

      // Above retail price MUST be rejected (400)
      const badSubmit = await http("/api/books/submit", {
        method: "POST",
        cookie: st1,
        jsonBody: {
          title: "Modern Compiler Implementation in Java",
          author: "Andrew Appel",
          category: "Computer Science",
          description: "Comprehensive compiler design textbook for CS courses.",
          originalRetailPriceSen: 18000,
          conditionGrade: "LIKE_NEW",
          approvedValueSen: 19000,
          lengthCm: 24,
          widthCm: 18,
          thicknessCm: 3.5,
          conditionNotes: "Clean copy, minimal wear.",
          isOrdinaryPrintedBook: true,
          isNotRareOrCollectible: true,
          isGoodPhysicalCondition: true,
        },
      });
      assert(badSubmit.status === 400, `Expected 400 when approved > retail, got ${badSubmit.status}`);

      // Valid submission with approved value > RM 100 but <= retail RM 180
      const okSubmit = await http("/api/books/submit", {
        method: "POST",
        cookie: st1,
        jsonBody: {
          title: "Modern Compiler Implementation in Java",
          author: "Andrew Appel",
          category: "Computer Science",
          description: "Comprehensive compiler design textbook for CS courses.",
          originalRetailPriceSen: 18000,
          conditionGrade: "LIKE_NEW",
          approvedValueSen: 13500,
          lengthCm: 24,
          widthCm: 18,
          thicknessCm: 3.5,
          conditionNotes: "Clean copy, minimal wear.",
          isOrdinaryPrintedBook: true,
          isNotRareOrCollectible: true,
          isGoodPhysicalCondition: true,
        },
      });
      assert(okSubmit.status === 201, `Valid > RM 100 submission failed: ${okSubmit.text}`);
      const newBookId = (okSubmit.json?.book as { id: string }).id;

      // Admin approve above retail MUST be rejected (400)
      const badApprove = await http(`/api/admin/inventory/${newBookId}/approve`, {
        method: "POST",
        cookie: adm,
        jsonBody: {
          copyId: "CBS-2026-0099",
          approvedValueSen: 18500,
          shelfLocation: "Rack C - Shelf 3",
        },
      });
      assert(badApprove.status === 400, `Expected 400 approving > retail, got ${badApprove.status}`);

      // Valid admin approval awards +15 credit score to owner (Student 1: 130 -> 145)
      const okApprove = await http(`/api/admin/inventory/${newBookId}/approve`, {
        method: "POST",
        cookie: adm,
        jsonBody: {
          copyId: "CBS-2026-0099",
          originalRetailPriceSen: 18000,
          conditionGrade: "LIKE_NEW",
          approvedValueSen: 13500,
          shelfLocation: "Rack C - Shelf 3",
        },
      });
      assert(okApprove.status === 200, `Approve failed: ${okApprove.text}`);

      const ownerAfter = await prisma.user.findUniqueOrThrow({ where: { email: "student1@student.usm.my" } });
      assert(ownerAfter.creditScore === 145, `Expected Student 1 score 145 (130+15), got ${ownerAfter.creditScore}`);

      const creditLogs = await prisma.auditLog.count({
        where: { actionType: "CREDIT_SCORE_UPDATED", entityId: ownerAfter.id },
      });
      assert(creditLogs >= 1, "Missing CREDIT_SCORE_UPDATED audit log");
      return "Retail cap enforced (submit & approve); RM 135/RM 180 approved; owner credit 130->145";
    }
  );

  // Scenario 8: Credit-tier deposit discounts & High-Risk > RM 100 block
  await runScenario(
    8,
    "Tiered deposit discounts & High-Risk > RM 100 reservation block",
    async () => {
      await resetAndSeedDatabase(prisma);
      const adm = await login("admin@usm.my", "admin123");
      const st1 = await login("student1@student.usm.my", "student123");
      const st2 = await login("student2@student.usm.my", "student123");
      const st3 = await login("student3@student.usm.my", "student123");

      // Return Student 3's overdue CBS-2026-0010 cleanly so only credit tier limit applies (55 - 20 = 35 High Risk)
      const loan10 = await prisma.loanReservation.findFirstOrThrow({
        where: { bookCopy: { copyId: "CBS-2026-0010" } },
      });
      const ret10 = await http(`/api/admin/circulation/${loan10.id}/return`, {
        method: "POST",
        cookie: adm,
        jsonBody: { outcome: "OK", returnConditionNotes: "Overdue return verified intact." },
      });
      assert(ret10.status === 200, `Return overdue loan failed: ${ret10.text}`);

      const s3After = await prisma.user.findUniqueOrThrow({ where: { email: "student3@student.usm.my" } });
      assert(s3After.creditScore === 35, `Expected Student 3 score 35 (55-20 overdue return), got ${s3After.creditScore}`);

      // High-Risk Student 3 blocked on CBS-2026-0001 (RM 165.00 > RM 100.00)
      const blockedHigh = await http("/api/loans/reserve", {
        method: "POST",
        cookie: st3,
        jsonBody: { bookCopyId: "CBS-2026-0001" },
      });
      assert(blockedHigh.status === 400, `Expected 400 for High Risk > RM 100, got ${blockedHigh.status}`);
      const highReasons = (blockedHigh.json?.reasons as { code: string }[] | undefined) ?? [];
      assert(
        highReasons.some((r) => r.code === "HIGH_RISK_VALUE_LIMIT"),
        `Expected HIGH_RISK_VALUE_LIMIT, got ${JSON.stringify(highReasons)}`
      );

      // High-Risk Student 3 allowed on CBS-2026-0002 (RM 65.00 <= RM 100.00), paying 100% (0% discount)
      const s3Ok = await http("/api/loans/reserve", {
        method: "POST",
        cookie: st3,
        jsonBody: { bookCopyId: "CBS-2026-0002" },
      });
      assert(s3Ok.status === 201, `High Risk <= RM 100 reserve failed: ${s3Ok.text}`);
      const s3Dep = s3Ok.json?.deposit as { baseValueSen: number; discountPercent: number; amountSen: number };
      assert(s3Dep.baseValueSen === 6500 && s3Dep.discountPercent === 0 && s3Dep.amountSen === 6500, "High Risk deposit mismatch");

      // Trusted Student 1 (130, 40% off) reserves CBS-2026-0003 (RM 135.00 -> RM 81.00) — Wait Student 1 owns 0003, use CBS-2026-0004 (RM 88.00 -> RM 52.80)
      const s1Ok = await http("/api/loans/reserve", {
        method: "POST",
        cookie: st1,
        jsonBody: { bookCopyId: "CBS-2026-0004" },
      });
      assert(s1Ok.status === 201, `Trusted reserve failed: ${s1Ok.text}`);
      const s1Dep = s1Ok.json?.deposit as { baseValueSen: number; discountPercent: number; amountSen: number };
      assert(s1Dep.baseValueSen === 8800 && s1Dep.discountPercent === 40 && s1Dep.amountSen === 5280, `Trusted deposit mismatch: ${JSON.stringify(s1Dep)}`);

      // Standard Student 2 (100, 20% off) reserves CBS-2026-0001 (RM 165.00 -> RM 132.00)
      const s2Ok = await http("/api/loans/reserve", {
        method: "POST",
        cookie: st2,
        jsonBody: { bookCopyId: "CBS-2026-0001" },
      });
      assert(s2Ok.status === 201, `Standard reserve failed: ${s2Ok.text}`);
      const s2Dep = s2Ok.json?.deposit as { baseValueSen: number; discountPercent: number; amountSen: number };
      assert(s2Dep.baseValueSen === 16500 && s2Dep.discountPercent === 20 && s2Dep.amountSen === 13200, `Standard deposit mismatch: ${JSON.stringify(s2Dep)}`);

      return "Trusted -40% (RM 88->52.80), Standard -20% (RM 165->132.00), High Risk 0% (RM 65->65.00) & >RM 100 blocked";
    }
  );

  // Scenario 9: Simulated USM Campus Identity Binding & Physical Matric Card Pickup Verification
  await runScenario(
    9,
    "USM Campus Identity OTP binding & physical Matric Card pickup verification",
    async () => {
      await resetAndSeedDatabase(prisma);
      const adm = await login("admin@usm.my", "admin123");
      const adminUser = await prisma.user.findUniqueOrThrow({
        where: { email: "admin@usm.my" },
      });

      // (a) Reject non-@student.usm.my email domain
      const badDomain = await http("/api/auth/register", {
        method: "POST",
        jsonBody: {
          name: "Test Outsider",
          matricNo: "199001",
          email: "outsider@gmail.com",
          password: "password123",
        },
      });
      assert(
        badDomain.status === 400,
        `Expected 400 for non-@student.usm.my email, got ${badDomain.status}`
      );

      // (b) Reject duplicate matricNo
      const dupMatric = await http("/api/auth/register", {
        method: "POST",
        jsonBody: {
          name: "Duplicate Student",
          matricNo: "161001",
          email: "dup161001@student.usm.my",
          password: "password123",
        },
      });
      assert(
        dupMatric.status === 409,
        `Expected 409 for duplicate matricNo, got ${dupMatric.status}`
      );

      // (c) Valid @student.usm.my registration -> unverified + 6-digit simulated OTP
      const reg = await http("/api/auth/register", {
        method: "POST",
        jsonBody: {
          name: "Nur Farah binti Ismail",
          matricNo: "165432",
          email: "farah165432@student.usm.my",
          password: "password123",
        },
      });
      assert(reg.status === 201 && reg.cookie.length > 0, `Registration failed: ${reg.text}`);
      const simOtp = reg.json?.simulatedOtp as { code: string; expiresAt: string };
      assert(/^\d{6}$/.test(simOtp?.code ?? ""), "Expected 6-digit simulated OTP");
      const regUser = reg.json?.user as { id: string; isCampusVerified: boolean };
      assert(regUser.isCampusVerified === false, "New user must start unverified");

      // (d) Unverified student blocked from reserving
      const blockedUnverified = await http("/api/loans/reserve", {
        method: "POST",
        cookie: reg.cookie,
        jsonBody: { bookCopyId: "CBS-2026-0002" },
      });
      assert(
        blockedUnverified.status === 400,
        `Expected 400 reserving while unverified, got ${blockedUnverified.status}`
      );
      const uReasons =
        (blockedUnverified.json?.reasons as { code: string }[] | undefined) ?? [];
      assert(
        uReasons.some((r) => r.code === "CAMPUS_UNVERIFIED"),
        `Expected CAMPUS_UNVERIFIED, got ${JSON.stringify(uReasons)}`
      );

      // (e) Invalid OTP rejected; valid OTP verifies & writes AuditLog
      const wrongOtp = await http("/api/auth/campus-otp/verify", {
        method: "POST",
        cookie: reg.cookie,
        jsonBody: { code: simOtp.code === "000000" ? "111111" : "000000" },
      });
      assert(wrongOtp.status === 400, "Wrong OTP must be rejected with 400");

      const okOtp = await http("/api/auth/campus-otp/verify", {
        method: "POST",
        cookie: reg.cookie,
        jsonBody: { code: simOtp.code },
      });
      assert(okOtp.status === 200, `Valid OTP failed: ${okOtp.text}`);

      const verifiedUser = await prisma.user.findUniqueOrThrow({
        where: { id: regUser.id },
      });
      assert(verifiedUser.isCampusVerified === true, "User should now be campus verified");
      assert(verifiedUser.campusOtpCode === null, "OTP code should be cleared after verification");
      assert(verifiedUser.campusVerifiedAt !== null, "campusVerifiedAt should be set");

      const verifyAudit = await prisma.auditLog.count({
        where: { actionType: "CAMPUS_IDENTITY_VERIFIED", entityId: regUser.id },
      });
      assert(verifyAudit >= 1, "CAMPUS_IDENTITY_VERIFIED audit log missing");

      // (f) Verified student reserves CBS-2026-0002
      const resOk = await http("/api/loans/reserve", {
        method: "POST",
        cookie: reg.cookie,
        jsonBody: { bookCopyId: "CBS-2026-0002" },
      });
      assert(resOk.status === 201, `Verified reserve failed: ${resOk.text}`);
      const newLoanId = (resOk.json?.loan as { id: string }).id;

      // (g) Collect WITHOUT matricCardVerifiedOnPickup fails (400)
      const collectNoCard = await http(`/api/admin/circulation/${newLoanId}/collect`, {
        method: "POST",
        cookie: adm,
        jsonBody: {
          verifiedCopyId: "CBS-2026-0002",
          verifiedMatricNo: "165432",
          matricCardVerifiedOnPickup: false,
        },
      });
      assert(
        collectNoCard.status === 400,
        `Collect without Matric Card check must return 400, got ${collectNoCard.status}`
      );

      // (h) Collect WITH matricCardVerifiedOnPickup: true succeeds & records verifiedByAdminId
      const collectOk = await http(`/api/admin/circulation/${newLoanId}/collect`, {
        method: "POST",
        cookie: adm,
        jsonBody: {
          verifiedCopyId: "CBS-2026-0002",
          verifiedMatricNo: "165432",
          matricCardVerifiedOnPickup: true,
        },
      });
      assert(collectOk.status === 200, `Collect with Matric Card check failed: ${collectOk.text}`);

      const issuedLoan = await prisma.loanReservation.findUniqueOrThrow({
        where: { id: newLoanId },
      });
      assert(
        issuedLoan.matricCardVerifiedOnPickup === true,
        "matricCardVerifiedOnPickup should be saved as true"
      );
      assert(
        issuedLoan.verifiedByAdminId === adminUser.id,
        "verifiedByAdminId should match Admin user id"
      );

      return "Domain & duplicate blocked; OTP verified (CAMPUS_UNVERIFIED cleared); physical Matric Card required & audited on pickup";
    }
  );

  // Scenario 10: Out-of-Band Email Reminders, Cron Endpoint & .ics Calendar Export
  await runScenario(
    10,
    "Dual-mode email reminders, daily cron dedup & .ics calendar export",
    async () => {
      await resetAndSeedDatabase(prisma);
      const adm = await login("admin@usm.my", "admin123");
      const st1 = await login("student1@student.usm.my", "student123");
      const st2 = await login("student2@student.usm.my", "student123");

      // (a) Cron endpoint creates simulated EmailOutbox entries
      const cron1 = await http("/api/cron/reminders");
      assert(cron1.status === 200 && cron1.json?.ok === true, `Cron sweep #1 failed: ${cron1.text}`);
      const emailsFirstRun = Number(cron1.json?.emailsCreated ?? 0);
      assert(emailsFirstRun >= 1, `Expected >= 1 reminder email on cron sweep #1, got ${emailsFirstRun}`);
      assert(
        Number(cron1.json?.simulatedEmailsCreated ?? 0) === emailsFirstRun,
        "Expected offline demo emails to use SIMULATED_OUTBOX / SIMULATED"
      );

      // (b) Same-day repeat sweep MUST deduplicate emails (0 duplicates)
      const cron2 = await http("/api/cron/reminders");
      assert(cron2.status === 200, `Cron sweep #2 failed: ${cron2.text}`);
      assert(
        Number(cron2.json?.emailsCreated ?? -1) === 0,
        `Expected 0 duplicate emails on same-day repeat sweep, got ${cron2.json?.emailsCreated}`
      );

      // (c) Flagging 90-day idle book (CBS-2026-0004) creates an IDLE_NOTICE email for owner
      const copy4 = await prisma.bookCopy.findUniqueOrThrow({
        where: { copyId: "CBS-2026-0004" },
      });
      const flagRes = await http(`/api/admin/idle-stock/${copy4.id}/flag`, {
        method: "POST",
        cookie: adm,
      });
      assert(flagRes.status === 200, `Idle flag failed: ${flagRes.text}`);
      const idleEmail = await prisma.emailOutbox.findFirst({
        where: {
          userId: copy4.ownerId,
          type: "IDLE_NOTICE",
          subject: { contains: "CBS-2026-0004" },
        },
      });
      assert(Boolean(idleEmail), "Expected IDLE_NOTICE EmailOutbox record for owner");

      // (d) .ics export on Student 1's active loan CBS-2026-0009
      const loan9 = await prisma.loanReservation.findFirstOrThrow({
        where: { bookCopy: { copyId: "CBS-2026-0009" } },
      });
      const icsBorrower = await fetch(`${BASE}/api/loans/${loan9.id}/calendar.ics`, {
        headers: { cookie: st1 },
      });
      assert(icsBorrower.status === 200, `Borrower .ics export failed: ${icsBorrower.status}`);
      assert(
        (icsBorrower.headers.get("content-type") ?? "").includes("text/calendar"),
        "Expected text/calendar content-type"
      );
      const icsBody = await icsBorrower.text();
      assert(icsBody.includes("BEGIN:VCALENDAR"), "Missing BEGIN:VCALENDAR");
      assert(icsBody.includes("SUMMARY:Return Book:"), "Missing Return Book SUMMARY");
      assert(icsBody.includes("TRIGGER:-P3D"), "Missing -P3D alarm trigger");
      assert(icsBody.includes("TRIGGER:-PT1H"), "Missing -PT1H alarm trigger");

      const icsAdmin = await fetch(`${BASE}/api/loans/${loan9.id}/calendar.ics`, {
        headers: { cookie: adm },
      });
      assert(icsAdmin.status === 200, `Admin .ics export failed: ${icsAdmin.status}`);

      // (e) Another student MUST receive 403
      const icsForbidden = await fetch(`${BASE}/api/loans/${loan9.id}/calendar.ics`, {
        headers: { cookie: st2 },
      });
      assert(
        icsForbidden.status === 403,
        `Expected 403 for unrelated student on .ics export, got ${icsForbidden.status}`
      );

      return `Cron created ${emailsFirstRun} simulated email(s), deduped repeat (0), idle email saved, .ics (-P3D/-PT1H) verified & 403 enforced`;
    }
  );

  // Scenario 11: Student Academic Profile & Dual-Mode AI Book Recommendations
  await runScenario(
    11,
    "Academic profile update & dual-mode AI book recommendations (EN/ZH + High-Risk filter)",
    async () => {
      await resetAndSeedDatabase(prisma);
      const st1 = await login("student1@student.usm.my", "student123");
      const st2 = await login("student2@student.usm.my", "student123");
      const st3 = await login("student3@student.usm.my", "student123");

      // Distinct recommendations for all 3 seeded students
      const r1En = await http("/api/recommendations?lang=en", { cookie: st1 });
      const r1Zh = await http("/api/recommendations?lang=zh", { cookie: st1 });
      const r2En = await http("/api/recommendations?lang=en", { cookie: st2 });
      const r3En = await http("/api/recommendations?lang=en", { cookie: st3 });

      assert(r1En.status === 200 && r1Zh.status === 200 && r2En.status === 200 && r3En.status === 200, "Recommendation API failed");
      const recs1 = (r1En.json?.recommendations as { copyId: string; approvedValueSen: number; payableDepositSen: number; discountPercent: number }[]) ?? [];
      const recs1Zh = (r1Zh.json?.recommendations as { copyId: string; reason: string }[]) ?? [];
      const recs2 = (r2En.json?.recommendations as { copyId: string }[]) ?? [];
      const recs3 = (r3En.json?.recommendations as { copyId: string; approvedValueSen: number }[]) ?? [];

      assert(recs1.length >= 3 && recs2.length >= 3 && recs3.length >= 3, "Expected >= 3 recs per student");
      assert(recs1Zh[0]?.reason && /[\u4e00-\u9fff]/.test(recs1Zh[0].reason), "Expected Simplified Chinese reason when lang=zh");
      assert(r3En.json?.highRiskFiltered === true, "Expected highRiskFiltered=true for Student 3");
      assert(recs3.every((b) => b.approvedValueSen <= 10000), "High-Risk Student 3 must NOT see > RM 100.00 recs");
      assert(recs1.every((b) => b.discountPercent === 40), "Expected Trusted 40% discount preview on Student 1 recs");
      assert(recs1[0].copyId !== recs2[0].copyId || recs2[0].copyId !== recs3[0].copyId, "Expected distinct top recs across different USM profiles");

      // Self-owned books must be excluded
      const s1Owned = await prisma.bookCopy.findMany({
        where: { owner: { email: "student1@student.usm.my" } },
        select: { copyId: true },
      });
      const s1OwnedSet = new Set(s1Owned.map((b) => b.copyId));
      assert(recs1.every((b) => !s1OwnedSet.has(b.copyId)), "Student 1 must not be recommended own books");

      // Update Student 1 profile via PATCH /api/account/profile (must NOT alter immutable email/matricNo)
      const patch = await http("/api/account/profile", {
        method: "PATCH",
        cookie: st1,
        jsonBody: {
          usmSchool: "School of Mathematical Sciences",
          major: "Statistics",
          favoriteGenres: ["Mathematics", "Algorithms"],
          readingBio: "Focusing on linear algebra and eigenvalues.",
          email: "hacked@gmail.com",
          matricNo: "999999",
        },
      });
      assert(patch.status === 200, `Profile update failed: ${patch.text}`);

      const s1Updated = await prisma.user.findUniqueOrThrow({
        where: { email: "student1@student.usm.my" },
      });
      assert(s1Updated.matricNo === "161001", "Matric No must stay immutable");
      assert(s1Updated.usmSchool === "School of Mathematical Sciences", "usmSchool not updated");

      const profAudit = await prisma.auditLog.count({
        where: { actionType: "PROFILE_PREFERENCES_UPDATED", entityId: s1Updated.id },
      });
      assert(profAudit >= 1, "PROFILE_PREFERENCES_UPDATED audit log missing");

      return `Distinct EN/ZH picks (${recs1.length}/${recs2.length}/${recs3.length}), High-Risk <= RM 100 enforced, profile saved immutably & audited`;
    }
  );

  // Also test clean cleanup of temporary PNG uploads
  for (const filePath of uploadedFilesToClean) {
    try {
      await unlink(filePath);
    } catch {
      // ignore if already removed
    }
  }

  // Keep references used cleanly to satisfy lint
  assert(Boolean(adminCookie && s1Cookie && s2Cookie && s3Cookie), "All demo sessions valid");

  console.log("\n=== ACCEPTANCE SCENARIO SUMMARY ===");
  for (const o of outcomes) {
    console.log(`${o.passed ? "PASS" : "FAIL"} | Scenario ${o.id}: ${o.title}`);
  }

  const failed = outcomes.filter((o) => !o.passed);
  if (failed.length > 0) {
    throw new Error(`${failed.length} scenario(s) failed.`);
  }
  console.log("\nALL 11 ACCEPTANCE SCENARIOS PASSED 100%!");
}

async function main(): Promise<void> {
  const proc = spawn("node", ["node_modules/next/dist/bin/next", "dev", "-p", String(PORT)], {
    stdio: ["ignore", "pipe", "pipe"],
  });

  try {
    await waitForServer();
    await runAllScenarios();
  } finally {
    try {
      proc.kill("SIGTERM");
    } catch {
      // ignore
    }
    // Always leave database in clean seeded state
    await resetAndSeedDatabase(prisma);
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("Verification failed:", err);
  process.exit(1);
});
