/**
 * Home "يحتاج إجراء": one place for everything that needs the admin's attention.
 * Pure (no React/HTTP) so it can be unit-tested; a null count means "could not be read".
 */
export type ActionPage = 'payments' | 'companies' | 'support';
export interface ActionItem { key: string; label: string; hint: string; count: number | null; amount?: number | null; page: ActionPage; tone: 'rose' | 'amber' | 'blue' }

export interface ActionInputs {
  now: Date;
  /** Normalized invoices (status already derived, e.g. 'overdue'); null when unreadable. */
  invoices: {status: string; balance: number | null}[] | null;
  companies: {expiry: string; subscriptionStatus: string; tenantStatus?: string}[];
  pendingUpgrades: number | null;
  /** /support/tickets/summary by state; null when unreadable. */
  tickets: {open?: number; in_progress?: number} | null;
}

const DAY = 86_400_000;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

export function buildActionItems(x: ActionInputs): ActionItem[] {
  const overdue = x.invoices?.filter(i => i.status === 'overdue') ?? null;
  const today = startOfDay(x.now);
  let expiring = 0, expired = 0;
  for (const c of x.companies) {
    if (c.subscriptionStatus === 'cancelled' || c.tenantStatus === 'suspended' || !/^\d{4}-\d{2}-\d{2}/.test(c.expiry)) continue;
    const days = Math.round((new Date(`${c.expiry.slice(0, 10)}T00:00:00`).getTime() - today) / DAY);
    if (days < 0 || c.subscriptionStatus === 'expired') expired++;
    else if (days <= 14) expiring++;
  }
  const openTickets = x.tickets ? (x.tickets.open ?? 0) + (x.tickets.in_progress ?? 0) : null;
  return [
    {key: 'overdue', label: 'فواتير متأخرة', hint: 'تجاوزت تاريخ الاستحقاق ولم تُسدد', count: overdue ? overdue.length : null, amount: overdue ? overdue.reduce((s, i) => s + (i.balance ?? 0), 0) : null, page: 'payments', tone: 'rose'},
    {key: 'expiring', label: 'تراخيص تنتهي خلال 14 يوماً', hint: 'جدّد قبل انقطاع الخدمة', count: expiring, page: 'companies', tone: 'amber'},
    {key: 'expired', label: 'تراخيص منتهية', hint: 'شركات فعّالة إدارياً باشتراك منتهٍ', count: expired, page: 'companies', tone: 'rose'},
    {key: 'upgrades', label: 'طلبات ترقية بانتظار القرار', hint: 'موافقة أو رفض', count: x.pendingUpgrades, page: 'payments', tone: 'blue'},
    {key: 'tickets', label: 'تذاكر تحتاج متابعة', hint: 'مفتوحة أو قيد المعالجة', count: openTickets, page: 'support', tone: 'amber'},
  ];
}

/** Items that actually need attention (unreadable ones are kept so the gap is visible). */
export const pendingOnly = (items: ActionItem[]) => items.filter(i => i.count === null || i.count > 0);
