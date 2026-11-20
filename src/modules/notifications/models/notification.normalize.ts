import {bool, code, isObj, num, pick, text, toList, type Raw} from '../../../shared/api/normalize';
import type {Page} from '../../../mocks/data';
import type {PlatformNotice} from './notification';

const TARGETS: Record<string, Page> = {
  tenant: 'companies', tenants: 'companies', company: 'companies', companies: 'companies',
  invoice: 'payments', invoices: 'payments', payment: 'payments', billing: 'payments',
  upgrade: 'payments', upgrade_request: 'payments', plan_upgrade_request: 'payments',
  ticket: 'support', support: 'support', support_ticket: 'support',
  announcement: 'announcements', plan: 'plans', plans: 'plans', subscription: 'field',
};

function target(x: Raw): Page | undefined {
  const t = isObj(x.target) ? x.target : undefined;
  const kind = code(t?.kind ?? t?.type ?? pick(x, 'target_kind', 'target_type', 'entity_type', 'kind', 'type'));
  if (TARGETS[kind]) return TARGETS[kind];
  // "invoice_paid", "ticket.created" → first segment
  const head = kind.split(/[._]/)[0];
  return TARGETS[head];
}

export function normalizeNotifications(raw: unknown): PlatformNotice[] {
  return toList(raw, 'notifications').filter(isObj).map((x, i) => {
    const createdAt = text(pick(x, 'created_at', 'date', 'sent_at', 'timestamp'));
    const readFlag = bool(pick(x, 'is_read', 'read'));
    const readAt = text(pick(x, 'read_at')) || (readFlag === true ? createdAt || 'read' : '');
    return {
      id: text(pick(x, 'id', 'notification_id')) || `notification-${i}`,
      title: text(pick(x, 'title', 'subject', 'heading')) || 'إشعار',
      body: text(pick(x, 'body', 'message', 'content', 'text', 'description')),
      created_at: createdAt,
      read_at: readAt || null,
      target: target(x),
    };
  });
}

/** /notifications/summary → unread count (null when the shape is unknown). */
export function normalizeUnreadCount(raw: unknown): number | null {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  if (!isObj(raw)) return null;
  const n = num(pick(raw, 'unread_count', 'unread', 'unread_total', 'total_unread', 'count'));
  return n === null ? null : Math.max(0, Math.trunc(n));
}
