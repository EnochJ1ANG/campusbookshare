import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NotificationsClient } from "@/components/NotificationsClient";
import { T } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/notifications");
  }

  const [notifications, emails] = await Promise.all([
    prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    }),
    prisma.emailOutbox.findMany({
      where: user.role === "ADMIN" ? {} : { userId: user.id },
      include:
        user.role === "ADMIN"
          ? { user: { select: { name: true, matricNo: true } } }
          : undefined,
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          <T k="notif.title" />
        </h2>
        <p className="text-sm text-slate-600">
          <T k="notif.subtitle" />
        </p>
      </div>

      <NotificationsClient
        isAdmin={user.role === "ADMIN"}
        notifications={notifications.map((n) => ({
          id: n.id,
          type: n.type,
          title: n.title,
          message: n.message,
          isRead: n.isRead,
          createdAt: n.createdAt.toISOString(),
        }))}
        emails={emails.map((e) => ({
          id: e.id,
          toEmail: e.toEmail,
          type: e.type,
          subject: e.subject,
          bodyText: e.bodyText,
          deliveryMode: e.deliveryMode,
          status: e.status,
          createdAt: e.createdAt.toISOString(),
          user: "user" in e ? (e.user as { name: string; matricNo: string }) : undefined,
        }))}
      />
    </div>
  );
}
