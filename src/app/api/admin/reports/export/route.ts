import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { requireApiAuth } from "@/lib/auth";
import { formatDate, formatRM } from "@/lib/format";
import {
  translateCategory,
  translateStatus,
  type Lang,
} from "@/lib/translations";

function csvCell(value: unknown): string {
  const str = String(value ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildCsv(headers: string[], rows: unknown[][]): string {
  const lines = [headers.map(csvCell).join(",")];
  for (const row of rows) {
    lines.push(row.map(csvCell).join(","));
  }
  return lines.join("\r\n");
}

export async function GET(request: Request) {
  const auth = await requireApiAuth(Role.ADMIN);
  if (auth.response) return auth.response;

  const { searchParams } = new URL(request.url);
  const type = (searchParams.get("type") ?? "").toLowerCase();
  const lang: Lang = searchParams.get("lang") === "zh" ? "zh" : "en";
  const stamp = new Date().toISOString().slice(0, 10);

  if (type === "circulation") {
    const loans = await prisma.loanReservation.findMany({
      include: {
        bookCopy: {
          select: {
            copyId: true,
            title: true,
            category: true,
            approvedValueSen: true,
            status: true,
          },
        },
        borrower: { select: { name: true, matricNo: true, email: true } },
        deposit: { select: { referenceId: true, amountSen: true, status: true } },
      },
      orderBy: { reservedAt: "desc" },
    });

    const headers =
      lang === "zh"
        ? [
            "借阅编号",
            "副本编号",
            "书名",
            "分类",
            "副本状态",
            "核定价值 (RM)",
            "借阅者姓名",
            "学号",
            "借阅状态",
            "预约日期",
            "取书截止",
            "取书日期",
            "应还日期",
            "归还日期",
            "无故爽约",
            "损坏争议",
            "押金参考号",
            "押金金额 (RM)",
            "押金状态",
          ]
        : [
            "Loan ID",
            "Copy ID",
            "Book Title",
            "Category",
            "Copy Status",
            "Approved Value (RM)",
            "Borrower Name",
            "Matric No",
            "Loan Status",
            "Reserved At",
            "Pickup Deadline",
            "Collected At",
            "Due Date",
            "Returned At",
            "Unexcused No-Show",
            "Damage Dispute",
            "Deposit Ref",
            "Deposit Amount (RM)",
            "Deposit Status",
          ];

    const yes = lang === "zh" ? "是" : "YES";
    const no = lang === "zh" ? "否" : "NO";
    const rows = loans.map((l) => [
      l.id,
      l.bookCopy.copyId,
      l.bookCopy.title,
      translateCategory(l.bookCopy.category, lang),
      translateStatus(l.bookCopy.status, lang),
      formatRM(l.bookCopy.approvedValueSen),
      l.borrower.name,
      l.borrower.matricNo,
      translateStatus(l.status, lang),
      formatDate(l.reservedAt, lang),
      formatDate(l.pickupDeadline, lang),
      formatDate(l.collectedAt, lang),
      formatDate(l.dueDate, lang),
      formatDate(l.returnedAt, lang),
      l.isUnexcusedNoShow ? yes : no,
      l.hasDamageDispute ? yes : no,
      l.deposit?.referenceId ?? "",
      l.deposit ? formatRM(l.deposit.amountSen) : "",
      l.deposit ? translateStatus(l.deposit.status, lang) : "",
    ]);

    await auditLog({
      actorId: auth.user.id,
      actionType: "ADMIN_REPORT_EXPORTED",
      entityType: "Report",
      entityId: "circulation-summary",
      summary: `Exported Circulation Summary CSV (${loans.length} records).`,
    });

    return new NextResponse(buildCsv(headers, rows), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="campusbookshare-circulation-${stamp}.csv"`,
      },
    });
  }

  if (type === "deposits") {
    const deposits = await prisma.deposit.findMany({
      include: {
        borrower: {
          select: { name: true, matricNo: true, email: true, creditScore: true },
        },
        loan: {
          select: {
            status: true,
            bookCopy: { select: { copyId: true, title: true } },
          },
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    const headers =
      lang === "zh"
        ? [
            "参考编号",
            "副本编号",
            "书名",
            "借阅者姓名",
            "学号",
            "信用分",
            "借阅状态",
            "核定赔付价值 (RM)",
            "折扣 (%)",
            "应付模拟押金 (RM)",
            "押金状态",
            "备注",
            "更新时间",
          ]
        : [
            "Reference ID",
            "Copy ID",
            "Book Title",
            "Borrower Name",
            "Matric No",
            "Credit Score",
            "Loan Status",
            "Base Value (RM)",
            "Discount (%)",
            "Payable Deposit (RM)",
            "Deposit Status",
            "Notes",
            "Updated At",
          ];

    const rows = deposits.map((d) => [
      d.referenceId,
      d.loan.bookCopy.copyId,
      d.loan.bookCopy.title,
      d.borrower.name,
      d.borrower.matricNo,
      d.borrower.creditScore,
      translateStatus(d.loan.status, lang),
      formatRM(d.baseValueSen),
      `${d.discountPercent}%`,
      formatRM(d.amountSen),
      translateStatus(d.status, lang),
      d.notes ?? "",
      formatDate(d.updatedAt, lang),
    ]);

    await auditLog({
      actorId: auth.user.id,
      actionType: "ADMIN_REPORT_EXPORTED",
      entityType: "Report",
      entityId: "deposit-ledger",
      summary: `Exported Simulated Deposit Ledger CSV (${deposits.length} records).`,
    });

    return new NextResponse(buildCsv(headers, rows), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="campusbookshare-deposits-${stamp}.csv"`,
      },
    });
  }

  return NextResponse.json(
    { error: "Invalid report type. Use ?type=circulation or ?type=deposits." },
    { status: 400 }
  );
}
