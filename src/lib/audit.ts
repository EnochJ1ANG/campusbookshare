import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface AuditLogInput {
  actorId?: string | null;
  actionType: string;
  entityType: string;
  entityId: string;
  summary: string;
}

/**
 * Shared audit logging helper used across all mutations and seed records.
 * Pass a Prisma TransactionClient (`tx`) when logging inside `prisma.$transaction`.
 */
export async function auditLog(
  input: AuditLogInput,
  tx?: Prisma.TransactionClient
) {
  const client = tx ?? prisma;
  return client.auditLog.create({
    data: {
      actorId: input.actorId ?? null,
      actionType: input.actionType,
      entityType: input.entityType,
      entityId: input.entityId,
      summary: input.summary,
    },
  });
}
