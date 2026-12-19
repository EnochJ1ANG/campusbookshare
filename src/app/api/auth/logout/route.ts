import { NextResponse } from "next/server";
import { auditLog } from "@/lib/audit";
import { clearSessionCookie, getCurrentUser } from "@/lib/auth";

export async function POST() {
  const user = await getCurrentUser();
  if (user) {
    await auditLog({
      actorId: user.id,
      actionType: "USER_LOGOUT",
      entityType: "User",
      entityId: user.id,
      summary: `${user.name} (${user.role}) signed out.`,
    });
  }
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
