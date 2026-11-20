/**
 * KOOMA central formatting service — the ONLY place numbers, money, percents
 * and dates are turned into display text. Pure functions (no React) so they
 * can be unit-tested and reused in strings (aria-labels, toasts, CSV).
 *
 * RTL rules:
 * - Digits are always Latin with thousands separators: 1,250,000.
 * - Money reads "number then currency" in Arabic order: 350,000 د.ع.
 *   formatMoney wraps the text in a Right-to-Left Isolate (RLI…PDI) so the
 *   order stays correct even if a parent element is dir="ltr".
 * - Ratios/IDs/dates are wrapped in a Left-to-Right Isolate so their digits
 *   keep LTR order without flipping the surrounding Arabic text.
 */

export const CURRENCY_LABEL = 'د.ع';
export const CURRENCY_CODE = 'IQD';
export const FALLBACK = '—';

/** Unicode bidi isolates (invisible). */
export const LRI = '⁦';
export const RLI = '⁧';
export const PDI = '⁩';

const ARABIC_INDIC = /[٠-٩]/g; // ٠-٩
const EXTENDED_ARABIC_INDIC = /[۰-۹]/g; // ۰-۹ (Persian/Urdu)

/** Converts Arabic-Indic / Persian digits and separators to Latin. */
export function toLatinDigits(value: string): string {
  return value
    .replace(ARABIC_INDIC, d => String(d.charCodeAt(0) - 0x0660))
    .replace(EXTENDED_ARABIC_INDIC, d => String(d.charCodeAt(0) - 0x06F0))
    .replace(/٫/g, '.') // Arabic decimal separator ٫
    .replace(/[٬،]/g, ','); // Arabic thousands separator ٬ and Arabic comma ،
}

/** Strips bidi isolates/marks so formatted strings can be compared or exported. */
export function stripBidi(value: string): string {
  return value.replace(/[⁦-⁩‎‏؜]/g, '');
}

/**
 * Lenient numeric parse for display: numbers, numeric strings with separators,
 * Arabic-Indic digits. Returns null for anything that is not a finite number.
 */
export function toNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'bigint') return Number(value);
  if (typeof value !== 'string') return null;
  const cleaned = toLatinDigits(stripBidi(value)).replace(/[,\s_]/g, '');
  if (!cleaned || !/^[-+]?\d*\.?\d+$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

const groupers = new Map<number, Intl.NumberFormat>();
function grouper(maxFractionDigits: number): Intl.NumberFormat {
  let f = groupers.get(maxFractionDigits);
  if (!f) {
    f = new Intl.NumberFormat('en-US', { maximumFractionDigits: maxFractionDigits, minimumFractionDigits: 0, useGrouping: true });
    groupers.set(maxFractionDigits, f);
  }
  return f;
}

export interface NumberFormatOptions { fallback?: string; maxFractionDigits?: number }

/** 1250000 → "1,250,000". Invalid → fallback ("—"). */
export function formatNumber(value: unknown, { fallback = FALLBACK, maxFractionDigits = 0 }: NumberFormatOptions = {}): string {
  const n = toNumber(value);
  if (n === null) return fallback;
  // Avoid "-0".
  const out = grouper(maxFractionDigits).format(n);
  return out === '-0' ? '0' : out;
}

/** Integer counts (truncated, never negative zero). */
export function formatCount(value: unknown, fallback = FALLBACK): string {
  const n = toNumber(value);
  return n === null ? fallback : formatNumber(Math.trunc(n), { fallback });
}

/** Money without bidi marks — for CSV/exports and comparisons: "350,000 د.ع". */
export function formatMoneyPlain(value: unknown, fallback = FALLBACK): string {
  const n = toNumber(value);
  return n === null ? fallback : `${formatNumber(Math.trunc(n))} ${CURRENCY_LABEL}`;
}

/** Money for display: "350,000 د.ع" isolated as RTL so the currency always follows the number. */
export function formatMoney(value: unknown, fallback = FALLBACK): string {
  const n = toNumber(value);
  return n === null ? fallback : `${RLI}${formatMoneyPlain(n)}${PDI}`;
}

/** Money split into parts (for components that style the currency separately). */
export function moneyParts(value: unknown): { amount: string; currency: string } | null {
  const n = toNumber(value);
  return n === null ? null : { amount: formatNumber(Math.trunc(n)), currency: CURRENCY_LABEL };
}

/** 45.4 → "45%"; digits controls decimals. */
export function formatPercent(value: unknown, { digits = 0, fallback = FALLBACK }: { digits?: number; fallback?: string } = {}): string {
  const n = toNumber(value);
  return n === null ? fallback : `${formatNumber(n, { maxFractionDigits: digits })}%`;
}

/** Wraps text in an LTR isolate (IDs, phone numbers, technical codes). */
export function ltr(value: string): string {
  return value ? `${LRI}${value}${PDI}` : value;
}

/** "1,250 / 5,000" kept in LTR order inside Arabic text. */
export function formatRatio(used: unknown, total: unknown, fallback = FALLBACK): string {
  return ltr(`${formatCount(used, fallback)} / ${formatCount(total, fallback)}`);
}

function toDate(value: unknown): Date | null {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === 'number') { const d = new Date(value); return Number.isNaN(d.getTime()) ? null : d; }
  if (typeof value !== 'string' || !value.trim()) return null;
  const raw = toLatinDigits(value.trim());
  // Date-only values are shown as-is (no timezone shift).
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) { const d = new Date(`${raw}T00:00:00`); return Number.isNaN(d.getTime()) ? null : d; }
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}
const pad = (n: number) => String(n).padStart(2, '0');

/** ISO-like local date "2026-11-20" (stable, unambiguous, Latin digits). */
export function formatDate(value: unknown, fallback = FALLBACK): string {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) return value.trim();
  const d = toDate(value);
  return d ? `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` : fallback;
}

/** "2026-11-20 14:05" in local time. */
export function formatDateTime(value: unknown, fallback = FALLBACK): string {
  const d = toDate(value);
  if (!d) return fallback;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) return formatDate(value, fallback);
  return `${formatDate(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/* ---------- Number-input helpers (pure; used by <NumberInput/>) ---------- */

/** Keeps only digits (after converting Arabic-Indic), drops leading zeros. */
export function sanitizeDigits(raw: string, maxDigits = 15): string {
  const digits = toLatinDigits(raw).replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  return digits.slice(0, Math.max(1, maxDigits));
}

/** "1250000" → "1,250,000" (string-based: safe beyond 2^53 for display). */
export function groupDigits(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** Number of digits before position `caret` in `text`. */
export function digitsBefore(text: string, caret: number): number {
  return toLatinDigits(text.slice(0, Math.max(0, caret))).replace(/\D/g, '').length;
}

/** Position in `formatted` right after the n-th digit (0 → start). */
export function caretForDigitIndex(formatted: string, digitIndex: number): number {
  if (digitIndex <= 0) return 0;
  let seen = 0;
  for (let i = 0; i < formatted.length; i++) {
    if (/\d/.test(formatted[i])) { seen++; if (seen === digitIndex) return i + 1; }
  }
  return formatted.length;
}

/** Display text for a numeric input value. */
export function formatInputValue(value: number | null | undefined, zeroAsEmpty = false): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '';
  if (zeroAsEmpty && value === 0) return '';
  return groupDigits(String(Math.trunc(Math.abs(value))));
}
