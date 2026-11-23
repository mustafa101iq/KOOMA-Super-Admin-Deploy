import {isObj, num, pick, text, toObject} from '../../../shared/api/normalize';

/** GET /tenants/{id}/subscription (PlatformSubscriptionDto, snake_case). */
export interface TenantSubscription {
  planId: string; planName: string; status: string; monthlyPrice: number | null;
  subscriberLimit: number | null; towerLimit: number | null; subscribersUsed: number | null; towersUsed: number | null;
  startsAt: string; endsAt: string; note: string;
}
/** GET /tenants/{id}/stats (PlatformTenantStatsDto). */
export interface TenantUsageStats {
  staffCount: number | null; remainingDays: number | null; subscriptionStatus: string;
  subscribersPercent: number | null; towersPercent: number | null;
}

export function normalizeSubscription(raw: unknown): TenantSubscription | null {
  const x = toObject(raw, 'subscription');
  if (!x) return null;
  const plan = isObj(x.plan) ? x.plan : undefined;
  return {
    planId: text(pick(x, 'plan_id')) || text(plan?.id), planName: text(pick(x, 'plan_name')) || text(plan?.name),
    status: text(pick(x, 'status', 'subscription_status')), monthlyPrice: num(pick(x, 'monthly_price', 'price')),
    subscriberLimit: num(pick(x, 'subscriber_limit')), towerLimit: num(pick(x, 'tower_limit')),
    subscribersUsed: num(pick(x, 'subscribers_used')), towersUsed: num(pick(x, 'towers_used')),
    startsAt: text(pick(x, 'starts_at', 'start_date')), endsAt: text(pick(x, 'ends_at', 'end_date')), note: text(pick(x, 'note')),
  };
}

export function normalizeTenantStats(raw: unknown): TenantUsageStats | null {
  const x = toObject(raw, 'stats');
  if (!x) return null;
  const usage = isObj(x.usage) ? x.usage : undefined;
  return {
    staffCount: num(pick(x, 'staff_count')), remainingDays: num(pick(x, 'remaining_days')), subscriptionStatus: text(pick(x, 'subscription_status')),
    subscribersPercent: num(usage?.subscribers_percent ?? pick(x, 'subscribers_percent')), towersPercent: num(usage?.towers_percent ?? pick(x, 'towers_percent')),
  };
}

export const SUBSCRIPTION_STATUSES = ['active', 'trial', 'expired', 'cancelled'] as const;
export const subscriptionStatusLabel: Record<string, string> = {active: 'فعّال', trial: 'تجريبي', expired: 'منتهي', cancelled: 'ملغي'};
export interface SubscriptionDraft {planId: string; endsAt: string; status: string; note: string}
export const subscriptionDraftFrom = (s: TenantSubscription): SubscriptionDraft => ({planId: s.planId, endsAt: s.endsAt.slice(0, 10), status: s.status, note: s.note});

/** UpdatePlatformSubscriptionRequest with ONLY the changed fields (all nullable in the contract). */
export function buildSubscriptionPatch(d: SubscriptionDraft, s: TenantSubscription): {ok: true; patch: Record<string, string>} | {ok: false; message: string} {
  const patch: Record<string, string> = {};
  if (d.planId && d.planId !== s.planId) patch.plan_id = d.planId;
  if (d.endsAt && d.endsAt !== s.endsAt.slice(0, 10)) { if (!/^\d{4}-\d{2}-\d{2}$/.test(d.endsAt)) return {ok: false, message: 'تاريخ الانتهاء غير صالح.'}; patch.ends_at = d.endsAt; }
  if (d.status && d.status !== s.status) patch.status = d.status;
  if (d.note.trim() !== s.note.trim()) patch.note = d.note.trim();
  if (!Object.keys(patch).length) return {ok: false, message: 'لم تغيّر أي حقل.'};
  return {ok: true, patch};
}
