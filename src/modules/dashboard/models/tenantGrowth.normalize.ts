import {isObj, num, pick, text, toList} from '../../../shared/api/normalize';

/** GET /stats/tenants → {rows:[{label, from, to, new_tenants}]} (PlatformTenantStatsSeriesDto). */
export interface GrowthRow { label: string; from: string; to: string; count: number }
export type GrowthPeriod = 'week' | 'month' | 'year';
export const growthPeriodLabel: Record<GrowthPeriod, string> = {week: 'هذا الأسبوع', month: 'هذا الشهر', year: 'هذه السنة'};

export function normalizeTenantGrowth(raw: unknown): GrowthRow[] {
  return toList(raw, 'rows', 'series', 'buckets').filter(isObj).map((x, i) => ({
    label: text(pick(x, 'label', 'name')) || text(pick(x, 'from')) || `#${i + 1}`,
    from: text(pick(x, 'from', 'start')), to: text(pick(x, 'to', 'end')),
    count: Math.max(0, Math.trunc(num(pick(x, 'new_tenants', 'count', 'value')) ?? 0)),
  }));
}
