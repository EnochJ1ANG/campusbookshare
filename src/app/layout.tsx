import type { Metadata } from "next";
import "./globals.css";
import { AppShell } from "@/components/AppShell";
import { LanguageProvider } from "@/lib/i18n";
import { getCurrentUser } from "@/lib/auth";
import { isDemoModeEnabled } from "@/lib/demo-mode";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "CampusBookShare — USM CAT304 Sustainable Book Sharing",
  description:
    "University campus printed-book sharing and borrowing platform aligned with UN SDG 12 Target 12.5.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getCurrentUser();
  const demoMode = isDemoModeEnabled();

  let unreadCount = 0;
  let unreadMessagesCount = 0;

  if (user) {
    const participantThreadFilter = {
      OR: [{ participantAId: user.id }, { participantBId: user.id }],
    };
    const [notifUnread, msgUnread] = await Promise.all([
      prisma.notification.count({
        where: { userId: user.id, isRead: false },
      }),
      prisma.directMessage.count({
        where: {
          senderId: { not: user.id },
          isRead: false,
          thread: participantThreadFilter,
        },
      }),
    ]);
    unreadCount = notifUnread;
    unreadMessagesCount = msgUnread;
  }

  const shellUser = user
    ? {
        id: user.id,
        name: user.name,
        matricNo: user.matricNo,
        email: user.email,
        role: user.role,
        isCampusVerified: user.isCampusVerified,
      }
    : null;

  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900">
        <LanguageProvider>
          <AppShell
            currentUser={shellUser}
            unreadCount={unreadCount}
            unreadMessagesCount={unreadMessagesCount}
            demoMode={demoMode}
          >
            {children}
          </AppShell>
        </LanguageProvider>
      </body>
    </html>
  );
}
