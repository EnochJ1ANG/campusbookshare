"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  BookOpen,
  BookPlus,
  BookmarkCheck,
  ClipboardList,
  Clock,
  FileSearch,
  FlaskConical,
  LayoutDashboard,
  Leaf,
  Library,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  PackageCheck,
  Repeat,
  ShieldCheck,
  UserCircle,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { CampusVerifiedBadge } from "@/components/CampusVerifiedBadge";
import { LanguageToggle, useI18n } from "@/lib/i18n";
import type { TranslationKey } from "@/lib/translations";

export interface ShellUser {
  id: string;
  name: string;
  matricNo: string;
  email: string;
  role: "STUDENT" | "ADMIN";
  isCampusVerified: boolean;
}

interface NavItem {
  href: string;
  labelKey: TranslationKey;
  icon: React.ComponentType<{ className?: string }>;
}

const PUBLIC_NAV: NavItem[] = [
  { href: "/", labelKey: "nav.overview", icon: LayoutDashboard },
  { href: "/catalogue", labelKey: "nav.catalogue", icon: Library },
  { href: "/loans", labelKey: "nav.loans", icon: ClipboardList },
];

const STUDENT_NAV: NavItem[] = [
  { href: "/account", labelKey: "nav.account", icon: UserCircle },
  { href: "/my-loans", labelKey: "nav.myLoans", icon: BookmarkCheck },
  { href: "/submit-book", labelKey: "nav.submitBook", icon: BookPlus },
  { href: "/my-books", labelKey: "nav.myBooks", icon: BookOpen },
  { href: "/messages", labelKey: "nav.messages", icon: MessageSquare },
  { href: "/notifications", labelKey: "nav.notifications", icon: Bell },
];

const ADMIN_NAV: NavItem[] = [
  { href: "/admin", labelKey: "nav.adminOverview", icon: ShieldCheck },
  { href: "/admin/circulation", labelKey: "nav.circulationDesk", icon: Repeat },
  { href: "/admin/deposits", labelKey: "nav.deposits", icon: Wallet },
  { href: "/admin/inventory", labelKey: "nav.inventory", icon: PackageCheck },
  { href: "/admin/idle-stock", labelKey: "nav.idleStock", icon: Clock },
  { href: "/admin/users", labelKey: "nav.usersAppeals", icon: Users },
  { href: "/messages", labelKey: "nav.messages", icon: MessageSquare },
  { href: "/notifications", labelKey: "nav.notifications", icon: Bell },
  { href: "/admin/audit", labelKey: "nav.auditTrail", icon: FileSearch },
  { href: "/admin/demo-tools", labelKey: "nav.demoTools", icon: FlaskConical },
];

export function AppShell({
  children,
  currentUser,
  unreadCount = 0,
  unreadMessagesCount = 0,
  demoMode = false,
}: {
  children: React.ReactNode;
  currentUser: ShellUser | null;
  unreadCount?: number;
  unreadMessagesCount?: number;
  demoMode?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useI18n();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [liveNotifUnread, setLiveNotifUnread] = useState(unreadCount);
  const [liveMsgUnread, setLiveMsgUnread] = useState(unreadMessagesCount);
  const [liveDemoMode, setLiveDemoMode] = useState(demoMode);

  useEffect(() => {
    setLiveDemoMode(demoMode);
  }, [demoMode]);

  useEffect(() => {
    let active = true;
    fetch("/api/system/demo-mode", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { demoMode?: boolean } | null) => {
        if (active && typeof data?.demoMode === "boolean") {
          setLiveDemoMode(data.demoMode);
        }
      })
      .catch(() => {
        // Keep server-provided value
      });
    return () => {
      active = false;
    };
  }, []);

  const visibleAdminNav = liveDemoMode
    ? ADMIN_NAV
    : ADMIN_NAV.filter((item) => item.href !== "/admin/demo-tools");

  useEffect(() => {
    setLiveNotifUnread(unreadCount);
  }, [unreadCount]);

  useEffect(() => {
    setLiveMsgUnread(unreadMessagesCount);
  }, [unreadMessagesCount]);

  useEffect(() => {
    if (!currentUser) return;
    let active = true;

    async function refreshUnreadCounts() {
      try {
        const res = await fetch("/api/unread-counts", { cache: "no-store" });
        if (!res.ok || !active) return;
        const data = (await res.json()) as {
          unreadNotifications?: number;
          unreadMessages?: number;
        };
        if (!active) return;
        if (typeof data.unreadNotifications === "number") {
          setLiveNotifUnread(data.unreadNotifications);
        }
        if (typeof data.unreadMessages === "number") {
          setLiveMsgUnread(data.unreadMessages);
        }
      } catch {
        // Ignore transient network errors during badge refresh
      }
    }

    const handleUnreadUpdated = () => {
      void refreshUnreadCounts();
    };

    window.addEventListener("campusbookshare:unread-updated", handleUnreadUpdated);
    return () => {
      active = false;
      window.removeEventListener(
        "campusbookshare:unread-updated",
        handleUnreadUpdated
      );
    };
  }, [currentUser]);

  const isActive = (href: string) => {
    if (href === "/" || href === "/admin") return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  async function handleLogout() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  const renderNavGroup = (
    headingKey: TranslationKey | null,
    items: NavItem[],
    closeMobile = false
  ) => (
    <div className="space-y-1">
      {headingKey && (
        <p className="px-3 pt-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          {t(headingKey)}
        </p>
      )}
      {items.map(({ href, labelKey, icon: Icon }) => {
        const active = isActive(href);
        const badge =
          href === "/notifications"
            ? liveNotifUnread
            : href === "/messages"
            ? liveMsgUnread
            : 0;
        return (
          <Link
            key={href}
            href={href}
            onClick={() => {
              if (closeMobile) setMobileOpen(false);
            }}
            className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              active
                ? "bg-emerald-50 text-emerald-800"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            <span className="flex items-center gap-3 min-w-0">
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  active ? "text-emerald-600" : "text-slate-400"
                }`}
              />
              <span className="truncate">{t(labelKey)}</span>
            </span>
            {badge > 0 && (
              <span className="inline-flex min-w-[18px] items-center justify-center rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                {badge > 99 ? "99+" : badge}
              </span>
            )}
          </Link>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-200 px-5">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white shadow-sm">
              <BookOpen className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <p className="text-sm font-bold tracking-tight text-slate-900">
                CampusBookShare
              </p>
              <p className="text-[11px] font-medium text-emerald-700">
                USM CAT304
              </p>
            </div>
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label={t("nav.explore")}>
          {renderNavGroup("nav.explore", PUBLIC_NAV)}
          {currentUser?.role === "STUDENT" &&
            renderNavGroup("nav.student", STUDENT_NAV)}
          {currentUser?.role === "ADMIN" &&
            renderNavGroup("nav.administration", visibleAdminNav)}
          {!currentUser && (
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
              <p className="font-semibold text-slate-800">{t("nav.memberAccess")}</p>
              <p className="mt-1 leading-relaxed">
                {t("nav.memberAccessDesc")}
              </p>
              <Link
                href="/login"
                className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
              >
                <LogIn className="h-3.5 w-3.5" />
                {t("nav.signIn")}
              </Link>
            </div>
          )}
        </nav>

        <div className="m-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
          <div className="flex items-center gap-2 text-emerald-800">
            <Leaf className="h-4 w-4 text-emerald-600" />
            <span className="text-xs font-semibold">{t("nav.sdgTitle")}</span>
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-emerald-900/80">
            {t("nav.sdgDesc")}
          </p>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 flex w-64 flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
                  <BookOpen className="h-4 w-4" />
                </div>
                <span className="text-sm font-bold text-slate-900">
                  CampusBookShare
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label={t("nav.closeMenu")}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="border-b border-slate-100 px-4 py-2.5">
              <LanguageToggle />
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4">
              {renderNavGroup("nav.explore", PUBLIC_NAV, true)}
              {currentUser?.role === "STUDENT" &&
                renderNavGroup("nav.student", STUDENT_NAV, true)}
              {currentUser?.role === "ADMIN" &&
                renderNavGroup("nav.administration", visibleAdminNav, true)}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-h-screen flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label={t("nav.openMenu")}
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-semibold text-slate-900 sm:text-base">
                CampusBookShare
              </h1>
              <p className="hidden text-xs text-slate-500 sm:block">
                {t("app.subtitle")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <LanguageToggle />

            <span className="hidden items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-800 xl:inline-flex">
              <Leaf className="h-3.5 w-3.5 text-teal-600" />
              SDG 12.5
            </span>

            {currentUser ? (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <Link
                  href="/messages"
                  aria-label={t("nav.messagesAria", { n: liveMsgUnread })}
                  className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-emerald-700"
                >
                  <MessageSquare className="h-4 w-4" />
                  {liveMsgUnread > 0 && (
                    <span className="absolute -top-1 -right-1 inline-flex min-w-[18px] items-center justify-center rounded-full bg-rose-600 px-1 py-0.5 text-[10px] font-bold leading-none text-white">
                      {liveMsgUnread > 99 ? "99+" : liveMsgUnread}
                    </span>
                  )}
                </Link>
                <Link
                  href="/notifications"
                  aria-label={t("nav.notificationsAria", { n: liveNotifUnread })}
                  className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-emerald-700"
                >
                  <Bell className="h-4 w-4" />
                  {liveNotifUnread > 0 && (
                    <span className="absolute -top-1 -right-1 inline-flex min-w-[18px] items-center justify-center rounded-full bg-rose-600 px-1 py-0.5 text-[10px] font-bold leading-none text-white">
                      {liveNotifUnread > 99 ? "99+" : liveNotifUnread}
                    </span>
                  )}
                </Link>
                <Link
                  href={currentUser.role === "ADMIN" ? "/admin" : "/account"}
                  className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs transition hover:bg-slate-100 md:flex"
                >
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                      currentUser.role === "ADMIN"
                        ? "bg-teal-600 text-white"
                        : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    {t(
                      currentUser.role === "ADMIN"
                        ? "common.role.ADMIN"
                        : "common.role.STUDENT"
                    )}
                  </span>
                  <span className="max-w-[130px] truncate font-medium text-slate-800">
                    {currentUser.name}
                  </span>
                  {currentUser.role === "STUDENT" && (
                    <CampusVerifiedBadge
                      verified={currentUser.isCampusVerified}
                      compact
                    />
                  )}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={signingOut}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">
                    {signingOut ? t("nav.signingOut") : t("nav.signOut")}
                  </span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/register"
                  className="hidden rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 sm:inline-flex"
                >
                  {t("nav.register")}
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  {t("nav.signIn")}
                </Link>
              </div>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>

        <footer className="border-t border-slate-200 bg-white px-4 py-4 text-center text-xs text-slate-500 sm:px-6 lg:px-8">
          {t("app.footer")}
        </footer>
      </div>
    </div>
  );
}
