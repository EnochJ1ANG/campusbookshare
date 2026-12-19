"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export function AuditFilters({
  initialQ,
  initialActionType,
  initialEntityType,
  initialRole,
  actionTypes,
  entityTypes,
}: {
  initialQ: string;
  initialActionType: string;
  initialEntityType: string;
  initialRole: string;
  actionTypes: string[];
  entityTypes: string[];
}) {
  const router = useRouter();
  const { t, tActionType, tEntityType, tRole } = useI18n();
  const [q, setQ] = useState(initialQ);
  const [actionType, setActionType] = useState(initialActionType);
  const [entityType, setEntityType] = useState(initialEntityType);
  const [role, setRole] = useState(initialRole);

  function apply(nextQ: string, nextAction: string, nextEntity: string, nextRole: string) {
    const params = new URLSearchParams();
    if (nextQ.trim()) params.set("q", nextQ.trim());
    if (nextAction !== "ALL") params.set("actionType", nextAction);
    if (nextEntity !== "ALL") params.set("entityType", nextEntity);
    if (nextRole !== "ALL") params.set("role", nextRole);
    const qs = params.toString();
    router.push(qs ? `/admin/audit?${qs}` : "/admin/audit");
  }

  function handleClear() {
    setQ("");
    setActionType("ALL");
    setEntityType("ALL");
    setRole("ALL");
    router.push("/admin/audit");
  }

  const hasFilters = Boolean(
    q || actionType !== "ALL" || entityType !== "ALL" || role !== "ALL"
  );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        apply(q, actionType, entityType, role);
      }}
      className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs md:grid-cols-12"
    >
      <div className="relative md:col-span-4">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("audit.searchPlaceholder")}
          aria-label={t("audit.searchPlaceholder")}
          className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-xs"
        />
      </div>

      <div className="md:col-span-3">
        <select
          value={actionType}
          onChange={(e) => {
            const val = e.target.value;
            setActionType(val);
            apply(q, val, entityType, role);
          }}
          aria-label={t("common.actionType")}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
        >
          <option value="ALL">{t("common.allActions")}</option>
          {actionTypes.map((a) => (
            <option key={a} value={a}>
              {tActionType(a)}
            </option>
          ))}
        </select>
      </div>

      <div className="md:col-span-2">
        <select
          value={entityType}
          onChange={(e) => {
            const val = e.target.value;
            setEntityType(val);
            apply(q, actionType, val, role);
          }}
          aria-label={t("common.entity")}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
        >
          <option value="ALL">{t("common.allEntities")}</option>
          {entityTypes.map((et) => (
            <option key={et} value={et}>
              {tEntityType(et)}
            </option>
          ))}
        </select>
      </div>

      <div className="md:col-span-1">
        <select
          value={role}
          onChange={(e) => {
            const val = e.target.value;
            setRole(val);
            apply(q, actionType, entityType, val);
          }}
          aria-label={t("common.roleFilter")}
          className="w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs"
        >
          <option value="ALL">{t("common.roleFilter")}</option>
          <option value="ADMIN">{tRole("ADMIN")}</option>
          <option value="STUDENT">{tRole("STUDENT")}</option>
        </select>
      </div>

      <div className="flex gap-2 md:col-span-2">
        <button
          type="submit"
          className="flex-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
        >
          {t("common.filter")}
        </button>
        {hasFilters && (
          <button
            type="button"
            onClick={handleClear}
            title={t("common.clearFilters")}
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-slate-600 hover:bg-slate-50"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </form>
  );
}
