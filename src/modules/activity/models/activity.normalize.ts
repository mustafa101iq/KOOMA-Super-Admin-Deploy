import type {TenantActivity} from '../../../core/api/operations.live';

/**
 * The deployed /tenant-activity response can differ from the documented DTO
 * (field names, nulls, or a list wrapped in an object). Normalize it so the
 * page never crashes while rendering. Display-only: no request is changed.
 */
type Raw = Record<string, unknown>;
const isObj = (v: unknown): v is Raw => !!v && typeof v === 'object' && !Array.isArray(v);

function text(v: unknown): string {
  if (v === null || v === undefined) return '';
  if (typeof v === 'string') return v;
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  if (isObj(v)) return text(v.name ?? v.title ?? v.username ?? v.id ?? '');
  return '';
}
function detailText(v: unknown): string | null {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'string') return v;
  try { const s = JSON.stringify(v); return s.length > 300 ? `${s.slice(0, 300)}…` : s; } catch { return null; }
}
const pick = (x: Raw, ...keys: string[]) => { for (const k of keys) { const v = x[k]; if (v !== undefined && v !== null && v !== '') return v; } return undefined; };

/** Category codes returned by GET /tenant-activity (kind/action). */
export const kindLabel: Record<string, string> = {tenant: 'الشركة', subscriber: 'المشتركون', subscription: 'الاشتراك', renewal: 'التجديد', plan_upgrade: 'ترقية الباقة'};

export function toActivityList(raw: unknown): unknown[] {
  if (Array.isArray(raw)) return raw;
  if (isObj(raw)) {
    for (const key of ['items', 'data', 'activities', 'results', 'rows']) {
      const v = raw[key];
      if (Array.isArray(v)) return v;
    }
  }
  return [];
}

export function normalizeActivity(raw: unknown): TenantActivity[] {
  return toActivityList(raw).filter(isObj).map((x, i) => {
    const tenant = isObj(x.tenant) ? x.tenant : undefined;
    const user = isObj(x.user) ? x.user : isObj(x.actor) ? x.actor : undefined;
    return {
      id: text(pick(x, 'id', 'activity_id')) || `activity-${i}`,
      actor: text(pick(x, 'actor', 'actor_name', 'user_name', 'performed_by', 'staff_name')) || text(user?.name ?? user?.username) || 'غير معروف',
      // Live API: `title` is the human sentence, `action`/`kind` are category codes (tenant, subscriber, ...).
      action: text(pick(x, 'title', 'action_label')) || kindLabel[text(pick(x, 'action', 'kind'))] || text(pick(x, 'action', 'type', 'event', 'kind')) || 'نشاط',
      subject: text(pick(x, 'subject', 'entity', 'target', 'tenant_name')) || text(tenant?.name) || '—',
      detail: detailText(pick(x, 'subtitle', 'detail', 'details', 'description', 'message', 'meta')),
      date: text(pick(x, 'date', 'created_at', 'occurred_at', 'timestamp', 'at')),
      source: text(pick(x, 'source', 'channel', 'origin')),
      tenant_id: text(pick(x, 'tenant_id', 'tenantId')) || text(tenant?.id),
    };
  });
}
