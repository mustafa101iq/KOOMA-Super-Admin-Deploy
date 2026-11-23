/**
 * Collection report for platform licence invoices (computed client-side from GET /invoices).
 * Drafts and cancelled invoices are excluded: they are not money owed.
 */
export interface ReportInvoice { number: string; id: string; tenantName: string; amount: number | null; paidAmount: number | null; balance: number | null; status: string; dueAt: string }
export type AgingKey = 'not_due' | 'd1_30' | 'd31_60' | 'd61_90' | 'd90_plus' | 'no_due';
export const agingLabel: Record<AgingKey, string> = {not_due: 'غير مستحقة بعد', d1_30: 'متأخرة 1–30 يوماً', d31_60: 'متأخرة 31–60 يوماً', d61_90: 'متأخرة 61–90 يوماً', d90_plus: 'متأخرة أكثر من 90 يوماً', no_due: 'بلا تاريخ استحقاق'};
export const AGING_ORDER: AgingKey[] = ['not_due', 'd1_30', 'd31_60', 'd61_90', 'd90_plus', 'no_due'];
export interface AgingBucket { key: AgingKey; count: number; amount: number }
export interface CollectionReport { billed: number; collected: number; outstanding: number; rate: number | null; buckets: AgingBucket[]; open: {invoice: ReportInvoice; days: number | null; bucket: AgingKey}[] }

const DAY = 86_400_000;
const excluded = (s: string) => s === 'draft' || s === 'cancelled';

export function agingBucket(dueAt: string, now: Date): {bucket: AgingKey; days: number | null} {
  if (!/^\d{4}-\d{2}-\d{2}/.test(dueAt)) return {bucket: 'no_due', days: null};
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const days = Math.round((today - new Date(`${dueAt.slice(0, 10)}T00:00:00`).getTime()) / DAY);
  if (days <= 0) return {bucket: 'not_due', days};
  return {bucket: days <= 30 ? 'd1_30' : days <= 60 ? 'd31_60' : days <= 90 ? 'd61_90' : 'd90_plus', days};
}

export function buildCollectionReport(invoices: ReportInvoice[], now = new Date()): CollectionReport {
  let billed = 0, collected = 0;
  const buckets = new Map<AgingKey, AgingBucket>(AGING_ORDER.map(k => [k, {key: k, count: 0, amount: 0}]));
  const open: CollectionReport['open'] = [];
  for (const inv of invoices) {
    if (excluded(inv.status)) continue;
    const amount = inv.amount ?? 0;
    const paid = inv.status === 'paid' ? (inv.paidAmount ?? amount) : (inv.paidAmount ?? 0);
    billed += amount; collected += Math.min(paid, amount || paid);
    const due = inv.status === 'paid' ? 0 : Math.max(0, inv.balance ?? amount - paid);
    if (due > 0) {
      const {bucket, days} = agingBucket(inv.dueAt, now);
      const b = buckets.get(bucket)!; b.count++; b.amount += due;
      open.push({invoice: inv, days, bucket});
    }
  }
  const outstanding = [...buckets.values()].reduce((s, b) => s + b.amount, 0);
  open.sort((a, b) => (b.days ?? -1) - (a.days ?? -1));
  return {billed, collected, outstanding, rate: billed > 0 ? Math.round(collected / billed * 1000) / 10 : null, buckets: AGING_ORDER.map(k => buckets.get(k)!), open};
}

/** CSV rows of the open (unpaid) invoices with their aging, oldest first. */
export function agingCsvRows(r: CollectionReport, formatDate: (v: string) => string): Array<Array<string | number>> {
  return r.open.map(({invoice: x, days, bucket}) => [x.number || x.id, x.tenantName, x.amount ?? '', x.paidAmount ?? 0, x.balance ?? '', formatDate(x.dueAt), days ?? '', agingLabel[bucket]]);
}
