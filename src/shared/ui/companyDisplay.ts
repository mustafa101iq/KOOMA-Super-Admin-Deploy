/** Display-only helpers shared by the Companies and Field Subscriptions pages. No data changes. */
type Named = { name: string };
type Placed = { governorate: string };

export function licenseHint(expiry: string): { text: string; tone: 'ok' | 'warn' | 'bad' | 'muted' } | null {
  if (!expiry) return null;
  const end = new Date(`${expiry}T00:00:00`);
  if (Number.isNaN(end.getTime())) return null;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const days = Math.round((end.getTime() - today.getTime()) / 86_400_000);
  if (days < 0) return { text: `انتهى منذ ${Math.abs(days)} يوم`, tone: 'bad' };
  if (days === 0) return { text: 'ينتهي اليوم', tone: 'bad' };
  if (days <= 14) return { text: `متبقٍ ${days} يوم`, tone: 'warn' };
  return { text: `متبقٍ ${days} يوم`, tone: 'muted' };
}
export const usageTone = (pct: number) => pct >= 90 ? 'bad' : pct >= 75 ? 'warn' : 'ok';
export const initial = (c: Named | string) => (typeof c === 'string' ? c : c.name).trim().slice(0, 1) || '•';
/** Server ids are UUIDs: show a short form, keep the full id in a tooltip. */
export const shortId = (id: string) => id.length > 12 ? id.slice(0, 8) : id;
/** The API has no province; the adapter fills a placeholder we don't repeat on every row. */
export const knownPlace = (c: Placed) => c.governorate && c.governorate !== 'غير مسجلة' ? c.governorate : '';
