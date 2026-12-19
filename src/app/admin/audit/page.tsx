import { Role, type Prisma } from "@prisma/client";
import { requirePageAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminSubNav } from "@/components/AdminSubNav";
import { AuditFilters } from "@/components/AuditFilters";
import { T, TAction, TDate, TEntity, TRole } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    actionType?: string;
    entityType?: string;
    role?: string;
  }>;
}) {
  await requirePageAuth("ADMIN", "/admin/audit");
  const params = await searchParams;
  const q = (params.q ?? "").trim();
  const actionType = (params.actionType ?? "ALL").trim() || "ALL";
  const entityType = (params.entityType ?? "ALL").trim() || "ALL";
  const role = (params.role ?? "ALL").trim() || "ALL";

  const where: Prisma.AuditLogWhereInput = {};
  if (q) {
    where.OR = [
      { summary: { contains: q, mode: "insensitive" } },
      { actionType: { contains: q, mode: "insensitive" } },
      { entityId: { contains: q, mode: "insensitive" } },
      { entityType: { contains: q, mode: "insensitive" } },
    ];
  }
  if (actionType !== "ALL") where.actionType = actionType;
  if (entityType !== "ALL") where.entityType = entityType;
  if (role === "ADMIN" || role === "STUDENT") {
    where.actor = { role: role as Role };
  }

  const [logs, actionRows, entityRows] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      include: {
        actor: { select: { name: true, matricNo: true, role: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 250,
    }),
    prisma.auditLog.findMany({
      select: { actionType: true },
      distinct: ["actionType"],
      orderBy: { actionType: "asc" },
    }),
    prisma.auditLog.findMany({
      select: { entityType: true },
      distinct: ["entityType"],
      orderBy: { entityType: "asc" },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          <T k="adm.auditTitle" />
        </h2>
        <p className="text-sm text-slate-600">
          <T k="adm.auditSub" vars={{ n: logs.length }} />
        </p>
      </div>

      <AdminSubNav />

      <AuditFilters
        initialQ={q}
        initialActionType={actionType}
        initialEntityType={entityType}
        initialRole={role}
        actionTypes={actionRows.map((a) => a.actionType)}
        entityTypes={entityRows.map((e) => e.entityType)}
      />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3"><T k="common.timestamp" /></th>
                <th className="px-4 py-3"><T k="common.actor" /></th>
                <th className="px-4 py-3"><T k="common.role" /></th>
                <th className="px-4 py-3"><T k="common.actionType" /></th>
                <th className="px-4 py-3"><T k="common.entity" /></th>
                <th className="px-5 py-3"><T k="common.summary" /></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((log) => (
                <tr key={log.id} className="align-top hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-5 py-3 text-slate-500">
                    <TDate value={log.createdAt} withTime />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <p className="font-medium text-slate-900">
                      {log.actor?.name ?? "System"}
                    </p>
                    {log.actor?.matricNo && (
                      <p className="font-mono text-[10px] text-slate-400">
                        {log.actor.matricNo}
                      </p>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {log.actor ? (
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                          log.actor.role === "ADMIN"
                            ? "bg-teal-100 text-teal-800"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        <TRole value={log.actor.role} />
                      </span>
                    ) : (
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">
                        <TRole value="SYSTEM" />
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold text-emerald-700">
                    <TAction value={log.actionType} />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                    <p className="font-medium">
                      <TEntity value={log.entityType} />
                    </p>
                    <p className="max-w-[140px] truncate font-mono text-[10px] text-slate-400">
                      {log.entityId}
                    </p>
                  </td>
                  <td className="px-5 py-3 text-slate-700">{log.summary}</td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                    <T k="audit.empty" />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
