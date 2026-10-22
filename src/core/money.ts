/** KOOMA Backend stores integer IQD (never USD or floating point). */
export function formatIqd(value: number): string {
  return `${Math.trunc(value).toLocaleString('en-US')} د.ع`;
}
export const isIraqiMobile = (s: string) => /^07\d{9}$/.test(s);
export function toIsoLocalDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}
