import { NotificationType, type Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import {
  clampCreditScore,
  CREDIT_SCORE_MAX,
  getCreditTierInfo,
  type CreditTierInfo,
} from "@/lib/credit";

export interface ApplyCreditScoreChangeInput {
  userId: string;
  actorId?: string | null;
  delta: number;
  reason: string;
  entityType?: string;
  entityId?: string;
  tx?: Prisma.TransactionClient;
}

export interface ApplyCreditScoreChangeResult {
  previousScore: number;
  newScore: number;
  delta: number;
  tier: CreditTierInfo;
}

/**
 * Server-side credit score updater.
 * Always clamps the score to [0, 150], records an AuditLog entry,
 * and creates a borrower Notification explaining the change and new tier.
 */
export async function applyCreditScoreChange({
  userId,
  actorId = null,
  delta,
  reason,
  entityType,
  entityId,
  tx,
}: ApplyCreditScoreChangeInput): Promise<ApplyCreditScoreChangeResult> {
  const client = tx ?? prisma;

  const user = await client.user.findUniqueOrThrow({
    where: { id: userId },
    select: { id: true, name: true, matricNo: true, creditScore: true },
  });

  const previousScore = clampCreditScore(user.creditScore);
  const newScore = clampCreditScore(previousScore + delta);
  const tier = getCreditTierInfo(newScore);
  const signedDelta = delta >= 0 ? `+${delta}` : `${delta}`;

  await client.user.update({
    where: { id: userId },
    data: { creditScore: newScore },
  });

  await client.notification.create({
    data: {
      userId,
      type: NotificationType.SYSTEM,
      title: `Credit Score ${signedDelta} (${newScore}/${CREDIT_SCORE_MAX})`,
      message: `${reason}. Credit score updated from ${previousScore} to ${newScore}/${CREDIT_SCORE_MAX} (Tier: ${tier.tier}, deposit discount: ${tier.discountPercent}%).`,
    },
  });

  const refContext =
    entityType && entityId ? ` [${entityType}:${entityId}]` : "";

  await auditLog(
    {
      actorId,
      actionType: "CREDIT_SCORE_UPDATED",
      entityType: "User",
      entityId: userId,
      summary: `${user.name} (${user.matricNo}) credit score ${signedDelta}: ${previousScore} -> ${newScore}/${CREDIT_SCORE_MAX} (${tier.tier}, ${tier.discountPercent}% discount). Reason: ${reason}${refContext}.`,
    },
    client
  );

  return { previousScore, newScore, delta, tier };
}
