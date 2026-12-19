"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { Globe } from "lucide-react";
import { formatDate, formatDateTime } from "@/lib/format";
import {
  translate,
  translateActionType,
  translateApiError,
  translateCategory,
  translateConditionGrade,
  translateConsentAction,
  translateCreditTier,
  translateDepositStatus,
  translateEligibilityReason,
  translateEntityType,
  translateGenre,
  translateNotificationType,
  translateRole,
  translateStatus,
  translateUsmSchool,
  type Lang,
  type TranslationKey,
} from "@/lib/translations";

const STORAGE_KEY = "cbs_lang";

interface I18nContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  tStatus: (status: string) => string;
  tDepositStatus: (status: string) => string;
  tRole: (role: string) => string;
  tCategory: (category: string) => string;
  tSchool: (school: string) => string;
  tGenre: (genre: string) => string;
  tConditionGrade: (grade: string) => string;
  tCreditTier: (tier: string) => string;
  tNotificationType: (type: string) => string;
  tConsentAction: (action: string) => string;
  tActionType: (actionType: string) => string;
  tEntityType: (entityType: string) => string;
  tReason: (code: string, fallbackEn: string) => string;
  tError: (rawMessage: string) => string;
  fmtDate: (date: Date | string | null | undefined) => string;
  fmtDateTime: (date: Date | string | null | undefined) => string;
}

const defaultCtx: I18nContextValue = {
  lang: "en",
  setLang: () => {},
  toggleLang: () => {},
  t: (key, vars) => translate(key, "en", vars),
  tStatus: (s) => translateStatus(s, "en"),
  tDepositStatus: (s) => translateDepositStatus(s, "en"),
  tRole: (r) => translateRole(r, "en"),
  tCategory: (c) => translateCategory(c, "en"),
  tSchool: (s) => translateUsmSchool(s, "en"),
  tGenre: (g) => translateGenre(g, "en"),
  tConditionGrade: (g) => translateConditionGrade(g, "en"),
  tCreditTier: (tier) => translateCreditTier(tier, "en"),
  tNotificationType: (n) => translateNotificationType(n, "en"),
  tConsentAction: (a) => translateConsentAction(a, "en"),
  tActionType: (a) => translateActionType(a, "en"),
  tEntityType: (e) => translateEntityType(e, "en"),
  tReason: (code, fallback) => translateEligibilityReason(code, fallback, "en"),
  tError: (m) => m,
  fmtDate: (d) => formatDate(d, "en"),
  fmtDateTime: (d) => formatDateTime(d, "en"),
};

const I18nContext = createContext<I18nContextValue>(defaultCtx);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  // Always initialize as "en" on SSR and initial hydration to avoid mismatch;
  // then restore preference from localStorage on client mount.
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "zh" || saved === "en") {
        setLangState(saved);
        document.documentElement.lang = saved === "zh" ? "zh-CN" : "en";
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const setLang = (next: Lang) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
      document.documentElement.lang = next === "zh" ? "zh-CN" : "en";
    } catch {
      // ignore
    }
  };

  const toggleLang = () => setLang(lang === "en" ? "zh" : "en");

  return (
    <I18nContext.Provider
      value={{
        lang,
        setLang,
        toggleLang,
        t: (key, vars) => translate(key, lang, vars),
        tStatus: (s) => translateStatus(s, lang),
        tDepositStatus: (s) => translateDepositStatus(s, lang),
        tRole: (r) => translateRole(r, lang),
        tCategory: (c) => translateCategory(c, lang),
        tSchool: (s) => translateUsmSchool(s, lang),
        tGenre: (g) => translateGenre(g, lang),
        tConditionGrade: (g) => translateConditionGrade(g, lang),
        tCreditTier: (tier) => translateCreditTier(tier, lang),
        tNotificationType: (n) => translateNotificationType(n, lang),
        tConsentAction: (a) => translateConsentAction(a, lang),
        tActionType: (a) => translateActionType(a, lang),
        tEntityType: (e) => translateEntityType(e, lang),
        tReason: (code, fallback) => translateEligibilityReason(code, fallback, lang),
        tError: (m) => translateApiError(m, lang),
        fmtDate: (d) => formatDate(d, lang),
        fmtDateTime: (d) => formatDateTime(d, lang),
      }}
    >
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}

export function T({
  k,
  vars,
}: {
  k: TranslationKey;
  vars?: Record<string, string | number>;
}) {
  const { t } = useI18n();
  return <>{t(k, vars)}</>;
}

export function TDate({
  value,
  withTime = false,
}: {
  value: Date | string | null | undefined;
  withTime?: boolean;
}) {
  const { fmtDate, fmtDateTime } = useI18n();
  return <>{withTime ? fmtDateTime(value) : fmtDate(value)}</>;
}

export function TCategory({ value }: { value: string }) {
  const { tCategory } = useI18n();
  return <>{tCategory(value)}</>;
}

export function TConditionGrade({ value }: { value: string }) {
  const { tConditionGrade } = useI18n();
  return <>{tConditionGrade(value)}</>;
}

export function TCreditTier({ value }: { value: string }) {
  const { tCreditTier } = useI18n();
  return <>{tCreditTier(value)}</>;
}

export function TRole({ value }: { value: string }) {
  const { tRole } = useI18n();
  return <>{tRole(value)}</>;
}

export function TConsent({ value }: { value: string }) {
  const { tConsentAction } = useI18n();
  return <>{tConsentAction(value)}</>;
}

export function TAction({ value }: { value: string }) {
  const { tActionType } = useI18n();
  return <>{tActionType(value)}</>;
}

export function TEntity({ value }: { value: string }) {
  const { tEntityType } = useI18n();
  return <>{tEntityType(value)}</>;
}

export function TReason({ code, fallback }: { code: string; fallback: string }) {
  const { tReason } = useI18n();
  return <>{tReason(code, fallback)}</>;
}

export function LanguageToggle({ className = "" }: { className?: string }) {
  const { lang, setLang } = useI18n();

  return (
    <div
      className={`inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-semibold ${className}`}
      role="group"
      aria-label={lang === "zh" ? "语言切换" : "Language switcher"}
    >
      <Globe className="mx-1.5 h-3.5 w-3.5 shrink-0 text-slate-400 hidden sm:block" />
      <button
        type="button"
        onClick={() => setLang("en")}
        className={`rounded-md px-2 py-1 transition ${
          lang === "en"
            ? "bg-white text-emerald-800 shadow-xs"
            : "text-slate-500 hover:text-slate-800"
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang("zh")}
        className={`rounded-md px-2 py-1 transition ${
          lang === "zh"
            ? "bg-white text-emerald-800 shadow-xs"
            : "text-slate-500 hover:text-slate-800"
        }`}
      >
        中文
      </button>
    </div>
  );
}
