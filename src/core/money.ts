import {formatMoney} from '../shared/format/format';
/** KOOMA Backend stores integer IQD (never USD or floating point).
 * Kept for compatibility: delegates to the central formatting service. */
export function formatIqd(value: number): string {
  return formatMoney(value);
}
export const isIraqiMobile = (s: string) => /^07\d{9}$/.test(s);
export function toIsoLocalDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}
