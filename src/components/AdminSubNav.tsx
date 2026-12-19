"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Clock,
  FileSearch,
  FlaskConical,
  PackageCheck,
  Repeat,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import type { TranslationKey } from "@/lib/translations";

const TABS: {
  href: string;
  labelKey: TranslationKey;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { href: "/admin", labelKey: "nav.overview", icon: ShieldCheck },
  { href: "/admin/circulation", labelKey: "nav.circulationDesk", icon: Repeat },
  { href: "/admin/deposits", labelKey: "nav.deposits", icon: Wallet },
  { href: "/admin/inventory", labelKey: "nav.inventory", icon: PackageCheck },
  { href: "/admin/idle-stock", labelKey: "nav.idleStock", icon: Clock },
  { href: "/admin/users", labelKey: "nav.usersAppeals", icon: Users },
  { href: "/admin/audit", labelKey: "nav.auditTrail", icon: FileSearch },
  { href: "/admin/demo-tools", labelKey: "nav.demoTools", icon: FlaskConical },
];

export function AdminSubNav() {
  const pathname = usePathname();
  const { t } = useI18n();
  const [demoMode, setDemoMode] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/system/demo-mode", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { demoMode?: boolean } | null) => {
        if (active && typeof data?.demoMode === "boolean") {
          setDemoMode(data.demoMode);
        }
      })
      .catch(() => {
        // Default false in production mode
      });
    return () => {
      active = false;
    };
  }, []);

  const visibleTabs = demoMode
    ? TABS
    : TABS.filter((tab) => tab.href !== "/admin/demo-tools");

  return (
    <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
      {visibleTabs.map(({ href, labelKey, icon: Icon }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
              active
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <Icon
              className={`h-3.5 w-3.5 ${active ? "text-emerald-600" : "text-slate-400"}`}
            />
            {t(labelKey)}
          </Link>
        );
      })}
    </div>
  );
}
