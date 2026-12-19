"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  GraduationCap,
  Save,
} from "lucide-react";
import {
  FAVORITE_GENRE_OPTIONS,
  MAJOR_SUGGESTIONS,
  USM_SCHOOLS,
} from "@/lib/profile-options";
import { useI18n } from "@/lib/i18n";

export function AcademicProfileCard({
  initialSchool,
  initialMajor,
  initialGenres,
  initialBio,
}: {
  initialSchool: string | null;
  initialMajor: string | null;
  initialGenres: string[];
  initialBio: string | null;
}) {
  const router = useRouter();
  const { t, tSchool, tGenre, tError } = useI18n();
  const [usmSchool, setUsmSchool] = useState(initialSchool ?? "");
  const [major, setMajor] = useState(initialMajor ?? "");
  const [favoriteGenres, setFavoriteGenres] = useState<string[]>(initialGenres);
  const [readingBio, setReadingBio] = useState(initialBio ?? "");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  function toggleGenre(genre: string) {
    setFavoriteGenres((prev) => {
      if (prev.includes(genre)) {
        return prev.filter((g) => g !== genre);
      }
      if (prev.length >= 10) return prev;
      return [...prev, genre];
    });
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          usmSchool: usmSchool || null,
          major: major.trim() || null,
          favoriteGenres,
          readingBio: readingBio.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: tError(data.error ?? "Unable to save academic & reading profile."),
        });
        return;
      }
      setFeedback({ type: "ok", text: t("profile.savedOk") });
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: tError("Network error") });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
          <GraduationCap className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            {t("profile.title")}
          </h3>
          <p className="text-xs text-slate-500">{t("profile.subtitle")}</p>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
            feedback.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {feedback.type === "ok" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="prof-school"
              className="block text-xs font-semibold text-slate-700"
            >
              {t("profile.schoolLabel")}
            </label>
            <select
              id="prof-school"
              value={usmSchool}
              onChange={(e) => setUsmSchool(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              <option value="">{t("profile.schoolPlaceholder")}</option>
              {USM_SCHOOLS.map((school) => (
                <option key={school} value={school}>
                  {tSchool(school)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="prof-major"
              className="block text-xs font-semibold text-slate-700"
            >
              {t("profile.majorLabel")}
            </label>
            <input
              id="prof-major"
              type="text"
              list="usm-major-presets"
              value={major}
              onChange={(e) => setMajor(e.target.value)}
              placeholder={t("profile.majorPlaceholder")}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
            <datalist id="usm-major-presets">
              {MAJOR_SUGGESTIONS.map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700">
              {t("profile.genresLabel")}
            </span>
            <span className="text-[11px] text-slate-500">
              {t("profile.genresHint", { n: favoriteGenres.length })}
            </span>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {FAVORITE_GENRE_OPTIONS.map((genre) => {
              const selected = favoriteGenres.includes(genre);
              return (
                <button
                  key={genre}
                  type="button"
                  onClick={() => toggleGenre(genre)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    selected
                      ? "border-emerald-500 bg-emerald-600 text-white shadow-xs"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50"
                  }`}
                >
                  {tGenre(genre)}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label
            htmlFor="prof-bio"
            className="block text-xs font-semibold text-slate-700"
          >
            {t("profile.bioLabel")}
          </label>
          <textarea
            id="prof-bio"
            rows={2}
            maxLength={300}
            value={readingBio}
            onChange={(e) => setReadingBio(e.target.value)}
            placeholder={t("profile.bioPlaceholder")}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? t("profile.saving") : t("profile.saveBtn")}
          </button>
        </div>
      </form>
    </section>
  );
}
