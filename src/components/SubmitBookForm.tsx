"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  BookPlus,
  Calculator,
  CheckCircle2,
  Upload,
} from "lucide-react";
import { BookCoverImage } from "@/components/BookCoverImage";
import {
  BOOK_CATEGORIES,
  FALLBACK_BOOK_IMAGE,
  MAX_LENGTH_CM,
  MAX_THICKNESS_CM,
  MAX_WIDTH_CM,
  validateBookSuitability,
} from "@/lib/constraints";
import {
  calculateSuggestedValueSen,
  CONDITION_DEPRECIATION_RATE,
  CONDITION_GRADES,
  type ConditionGradeValue,
} from "@/lib/credit";
import { formatRM } from "@/lib/format";
import { compressImageToDataUrl } from "@/lib/image-compress";
import { useI18n } from "@/lib/i18n";

export function SubmitBookForm() {
  const router = useRouter();
  const { t, tCategory, tConditionGrade, tError } = useI18n();
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [isbn, setIsbn] = useState("");
  const [category, setCategory] = useState<string>(BOOK_CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [retailPriceRM, setRetailPriceRM] = useState("100.00");
  const [conditionGrade, setConditionGrade] = useState<ConditionGradeValue>("GOOD");
  const [valueRM, setValueRM] = useState("55.00");
  const [lengthCm, setLengthCm] = useState("24");
  const [widthCm, setWidthCm] = useState("18");
  const [thicknessCm, setThicknessCm] = useState("3");
  const [conditionNotes, setConditionNotes] = useState("");
  const [photoUrl, setPhotoUrl] = useState(FALLBACK_BOOK_IMAGE);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [isOrdinaryPrintedBook, setIsOrdinaryPrintedBook] = useState(false);
  const [isNotRareOrCollectible, setIsNotRareOrCollectible] = useState(false);
  const [isGoodPhysicalCondition, setIsGoodPhysicalCondition] = useState(false);

  const [errors, setErrors] = useState<string[]>([]);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrors([]);
    setUploadingPhoto(true);
    try {
      const compressedDataUrl = await compressImageToDataUrl(file, 800, 0.75);
      setPhotoUrl(compressedDataUrl);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unsupported image format.";
      setErrors([tError(msg)]);
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrors([]);
    setSuccess(null);

    // Client-side validation matching server constraints
    const clientErrors: string[] = [];
    const parsedRetailRM = Number.parseFloat(retailPriceRM);
    const originalRetailPriceSen = Number.isFinite(parsedRetailRM)
      ? Math.round(parsedRetailRM * 100)
      : NaN;
    const parsedRM = Number.parseFloat(valueRM);
    const approvedValueSen = Number.isFinite(parsedRM)
      ? Math.round(parsedRM * 100)
      : NaN;
    const len = Number.parseFloat(lengthCm);
    const wid = Number.parseFloat(widthCm);
    const thk = Number.parseFloat(thicknessCm);

    if (!Number.isFinite(originalRetailPriceSen) || originalRetailPriceSen < 100) {
      clientErrors.push(t("val.errMinRetail"));
    }
    if (!Number.isFinite(approvedValueSen) || approvedValueSen < 100) {
      clientErrors.push(t("sub.errMinVal"));
    } else if (
      Number.isFinite(originalRetailPriceSen) &&
      approvedValueSen > originalRetailPriceSen
    ) {
      clientErrors.push(t("sub.errMaxVal"));
    }
    if (!Number.isFinite(len) || len <= 0 || len > MAX_LENGTH_CM) {
      clientErrors.push(t("sub.errLen"));
    }
    if (!Number.isFinite(wid) || wid <= 0 || wid > MAX_WIDTH_CM) {
      clientErrors.push(t("sub.errWid"));
    }
    if (!Number.isFinite(thk) || thk <= 0 || thk > MAX_THICKNESS_CM) {
      clientErrors.push(t("sub.errThk"));
    }
    if (!isOrdinaryPrintedBook) {
      clientErrors.push(t("sub.errCheckOrdinary"));
    }
    if (!isNotRareOrCollectible) {
      clientErrors.push(t("sub.errCheckNotRare"));
    }
    if (!isGoodPhysicalCondition) {
      clientErrors.push(t("sub.errCheckClean"));
    }

    const suitabilityErrors = validateBookSuitability({
      title,
      description,
      conditionNotes,
      category,
    });
    clientErrors.push(...suitabilityErrors);

    if (clientErrors.length > 0) {
      setErrors(clientErrors);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/books/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          author,
          isbn: isbn.trim() || null,
          category,
          description,
          originalRetailPriceSen,
          conditionGrade,
          approvedValueSen,
          lengthCm: len,
          widthCm: wid,
          thicknessCm: thk,
          conditionNotes,
          conditionPhotoUrl: photoUrl,
          isOrdinaryPrintedBook,
          isNotRareOrCollectible,
          isGoodPhysicalCondition,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrors(
          Array.isArray(data.suitabilityErrors) && data.suitabilityErrors.length > 0
            ? data.suitabilityErrors.map((msg: string) => tError(msg))
            : [tError(data.error ?? "Unable to submit book.")]
        );
        return;
      }

      setSuccess(
        t("sub.successMsg", { title: data.book.title, id: data.book.copyId })
      );
      setTitle("");
      setAuthor("");
      setIsbn("");
      setDescription("");
      setConditionNotes("");
      setPhotoUrl(FALLBACK_BOOK_IMAGE);
      setIsOrdinaryPrintedBook(false);
      setIsNotRareOrCollectible(false);
      setIsGoodPhysicalCondition(false);
      router.refresh();
    } catch {
      setErrors([tError("Network error")]);
    } finally {
      setSubmitting(false);
    }
  }

  const parsedRetail = Number.parseFloat(retailPriceRM);
  const retailSen = Number.isFinite(parsedRetail)
    ? Math.round(parsedRetail * 100)
    : 0;
  const suggestedSen = calculateSuggestedValueSen(retailSen, conditionGrade);
  const previewSen = Number.isFinite(Number.parseFloat(valueRM))
    ? Math.round(Number.parseFloat(valueRM) * 100)
    : 0;
  const exceedsRetail = retailSen > 0 && previewSen > retailSen;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {errors.length > 0 && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 space-y-1">
          <div className="flex items-center gap-2 font-semibold text-rose-900">
            <AlertCircle className="h-4 w-4 text-rose-600" />
            {t("sub.blockedHeader")}
          </div>
          <ul className="list-disc pl-6 space-y-0.5">
            {errors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {success && (
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <div>
            <p className="font-semibold">{t("sub.successTitle")}</p>
            <p className="mt-0.5">{success}</p>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="sb-title" className="block text-xs font-semibold text-slate-700">
                {t("sub.bookTitle")}
              </label>
              <input
                id="sb-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t("sub.titlePlaceholder")}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label htmlFor="sb-author" className="block text-xs font-semibold text-slate-700">
                {t("sub.author")}
              </label>
              <input
                id="sb-author"
                type="text"
                required
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder={t("sub.authorPlaceholder")}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label htmlFor="sb-isbn" className="block text-xs font-semibold text-slate-700">
                {t("sub.isbn")}
              </label>
              <input
                id="sb-isbn"
                type="text"
                value={isbn}
                onChange={(e) => setIsbn(e.target.value)}
                placeholder="978-..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label htmlFor="sb-category" className="block text-xs font-semibold text-slate-700">
                {t("sub.category")}
              </label>
              <select
                id="sb-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
                {BOOK_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {tCategory(cat)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sb-retail" className="block text-xs font-semibold text-slate-700">
                {t("val.retailPriceRequired")}
              </label>
              <input
                id="sb-retail"
                type="number"
                step="0.01"
                min="1"
                required
                value={retailPriceRM}
                onChange={(e) => setRetailPriceRM(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label htmlFor="sb-grade" className="block text-xs font-semibold text-slate-700">
                {t("val.conditionGradeRequired")}
              </label>
              <select
                id="sb-grade"
                value={conditionGrade}
                onChange={(e) =>
                  setConditionGrade(e.target.value as ConditionGradeValue)
                }
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
                {CONDITION_GRADES.map((grade) => (
                  <option key={grade} value={grade}>
                    {tConditionGrade(grade)}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-start gap-2">
                  <Calculator className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  <div>
                    <p className="text-xs font-bold text-emerald-900">
                      {t("val.calcTitle")}
                    </p>
                    <p className="text-[11px] text-emerald-800/80">
                      {t("val.calcFormula")}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={suggestedSen <= 0}
                  onClick={() => setValueRM((suggestedSen / 100).toFixed(2))}
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                >
                  {t("val.applySuggested")}
                </button>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-lg border border-emerald-200 bg-white px-3 py-2">
                <span className="text-xs text-slate-600">
                  {t("val.suggestedLabel")}{" "}
                  <span className="font-mono text-[11px] text-slate-500">
                    ({formatRM(retailSen)} ×{" "}
                    {Math.round(CONDITION_DEPRECIATION_RATE[conditionGrade] * 100)}%)
                  </span>
                </span>
                <span className="text-base font-bold tabular-nums text-emerald-800">
                  {formatRM(suggestedSen)}
                </span>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="sb-value" className="block text-xs font-semibold text-slate-700">
                {t("sub.valueRM")}
              </label>
              <input
                id="sb-value"
                type="number"
                step="0.01"
                min="1"
                max={retailSen > 0 ? (retailSen / 100).toFixed(2) : undefined}
                required
                value={valueRM}
                onChange={(e) => setValueRM(e.target.value)}
                className={`mt-1.5 w-full rounded-lg border bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                  exceedsRetail
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                    : "border-slate-300 focus:border-emerald-500 focus:ring-emerald-500/20"
                }`}
              />
              <p className="mt-1 text-[11px] text-slate-500">
                {t("sub.valuePreview")}{" "}
                <span className="font-semibold text-emerald-700">
                  {formatRM(previewSen)}
                </span>{" "}
                / {formatRM(retailSen)}
              </p>
              {exceedsRetail && (
                <p className="mt-1 text-[11px] font-semibold text-rose-700">
                  {t("val.exceedsRetailWarn")}
                </p>
              )}
            </div>
          </div>

          {/* Physical Dimensions */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <p className="text-xs font-semibold text-slate-700">
              {t("sub.dimensionsTitle")}
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="sb-len" className="block text-[11px] font-medium text-slate-600">
                  {t("sub.lenLabel")}
                </label>
                <input
                  id="sb-len"
                  type="number"
                  step="0.1"
                  min="0.1"
                  max={MAX_LENGTH_CM}
                  required
                  value={lengthCm}
                  onChange={(e) => setLengthCm(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="sb-wid" className="block text-[11px] font-medium text-slate-600">
                  {t("sub.widLabel")}
                </label>
                <input
                  id="sb-wid"
                  type="number"
                  step="0.1"
                  min="0.1"
                  max={MAX_WIDTH_CM}
                  required
                  value={widthCm}
                  onChange={(e) => setWidthCm(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="sb-thk" className="block text-[11px] font-medium text-slate-600">
                  {t("sub.thkLabel")}
                </label>
                <input
                  id="sb-thk"
                  type="number"
                  step="0.1"
                  min="0.1"
                  max={MAX_THICKNESS_CM}
                  required
                  value={thicknessCm}
                  onChange={(e) => setThicknessCm(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="sb-desc" className="block text-xs font-semibold text-slate-700">
              {t("sub.description")}
            </label>
            <textarea
              id="sb-desc"
              required
              minLength={5}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t("sub.descPlaceholder")}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <label htmlFor="sb-cond" className="block text-xs font-semibold text-slate-700">
              {t("sub.conditionNotes")}
            </label>
            <textarea
              id="sb-cond"
              required
              minLength={3}
              rows={2}
              value={conditionNotes}
              onChange={(e) => setConditionNotes(e.target.value)}
              placeholder={t("sub.condPlaceholder")}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
        </div>

        {/* Right: Photo Upload + Policy Checklist */}
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <p className="text-xs font-semibold text-slate-700">
              {t("sub.photoTitle")}
            </p>
            <BookCoverImage
              src={photoUrl}
              alt={t("sub.photoTitle")}
              className="aspect-[3/4] w-full rounded-lg border border-slate-200 bg-white object-cover"
            />
            <label className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100">
              <Upload className="h-3.5 w-3.5" />
              {uploadingPhoto ? t("sub.uploading") : t("sub.uploadPhoto")}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </label>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-2.5 text-xs text-slate-700">
            <p className="font-semibold text-emerald-900">
              {t("sub.checklistTitle")}
            </p>
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isOrdinaryPrintedBook}
                onChange={(e) => setIsOrdinaryPrintedBook(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span>{t("sub.checkOrdinary")}</span>
            </label>
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isNotRareOrCollectible}
                onChange={(e) => setIsNotRareOrCollectible(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span>{t("sub.checkNotRare")}</span>
            </label>
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isGoodPhysicalCondition}
                onChange={(e) => setIsGoodPhysicalCondition(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span>{t("sub.checkClean")}</span>
            </label>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
        <button
          type="submit"
          disabled={submitting || uploadingPhoto}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
        >
          <BookPlus className="h-4 w-4" />
          {submitting ? t("sub.submitting") : t("sub.submitBtn")}
        </button>
      </div>
    </form>
  );
}
