/**
 * Formats integer Malaysian sen as strictly `RM XX.XX`.
 * Examples:
 *  - formatRM(4500)  -> "RM 45.00"
 *  - formatRM(10000) -> "RM 100.00"
 *  - formatRM(50)    -> "RM 0.50"
 *  - formatRM(-250)  -> "-RM 2.50"
 */
export function formatRM(sen: number): string {
  const safeSen = Math.round(Number.isFinite(sen) ? sen : 0);
  const sign = safeSen < 0 ? "-" : "";
  const abs = Math.abs(safeSen);
  const ringgit = Math.floor(abs / 100);
  const cents = String(abs % 100).padStart(2, "0");
  return `${sign}RM ${ringgit}.${cents}`;
}

/**
 * Adds collection-point operating days, skipping weekends (Saturday & Sunday).
 */
export function addOperatingDays(start: Date, operatingDays: number): Date {
  const result = new Date(start.getTime());
  let remaining = Math.max(0, Math.floor(operatingDays));

  while (remaining > 0) {
    result.setDate(result.getDate() + 1);
    const day = result.getDay(); // 0 = Sun, 6 = Sat
    if (day !== 0 && day !== 6) {
      remaining -= 1;
    }
  }

  return result;
}

/**
 * Subtracts collection-point operating days, skipping weekends (Saturday & Sunday).
 * Used by the Admin Demo Simulation Toolbar to simulate pickup timeouts.
 */
export function subtractOperatingDays(start: Date, operatingDays: number): Date {
  const result = new Date(start.getTime());
  let remaining = Math.max(0, Math.floor(operatingDays));

  while (remaining > 0) {
    result.setDate(result.getDate() - 1);
    const day = result.getDay(); // 0 = Sun, 6 = Sat
    if (day !== 0 && day !== 6) {
      remaining -= 1;
    }
  }

  return result;
}

/**
 * Adds calendar days to a date (e.g., 14-day loan period).
 */
export function addCalendarDays(start: Date, days: number): Date {
  const result = new Date(start.getTime());
  result.setDate(result.getDate() + days);
  return result;
}

/**
 * Whole days elapsed from `from` to `to` (defaults to now).
 * Positive when `to` is after `from`.
 */
export function daysBetween(from: Date | string, to: Date = new Date()): number {
  const start = typeof from === "string" ? new Date(from) : from;
  const diffMs = to.getTime() - start.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

export function formatDate(
  date: Date | string | null | undefined,
  lang: "en" | "zh" = "en"
): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(lang === "zh" ? "zh-CN" : "en-MY", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(
  date: Date | string | null | undefined,
  lang: "en" | "zh" = "en"
): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(lang === "zh" ? "zh-CN" : "en-MY", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function generateCopyId(seq: number, year: number = new Date().getFullYear()): string {
  return `CBS-${year}-${String(seq).padStart(4, "0")}`;
}

export function generateDepositRef(seq: number, date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `DEP-${year}${month}-${String(seq).padStart(4, "0")}`;
}
