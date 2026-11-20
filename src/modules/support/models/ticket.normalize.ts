import {bool, code, isObj, num, pick, text, toList, toObject, type Raw} from '../../../shared/api/normalize';

export type TicketStatus = 'open' | 'progress' | 'closed' | 'unknown';
export type TicketPriority = 'high' | 'medium' | 'low' | 'unknown';
export interface TicketMessage { id: string; author: string; body: string; createdAt: string; fromPlatform: boolean }
export interface SupportTicket {
  id: string; number: string; subject: string; body: string;
  tenantId: string; tenantName: string;
  status: TicketStatus; rawStatus: string;
  priority: TicketPriority; category: string; assignee: string;
  createdAt: string; updatedAt: string;
  messages: TicketMessage[];
}
export interface TicketSummary { total: number | null; open: number | null; progress: number | null; closed: number | null }

export const ticketStatusLabel: Record<TicketStatus, string> = {open: 'مفتوحة', progress: 'قيد المتابعة', closed: 'مغلقة', unknown: 'غير معروفة'};
/** Exact server statuses (live, 2026-11-20): open, in_progress, waiting_tenant, resolved, closed. */
export const ticketRawStatusLabel: Record<string, string> = {open: 'مفتوحة', in_progress: 'قيد المتابعة', waiting_tenant: 'بانتظار رد الشركة', resolved: 'محلولة', closed: 'مغلقة'};
export const ticketDisplayStatus = (t: {status: TicketStatus; rawStatus: string}) => ticketRawStatusLabel[t.rawStatus] ?? (t.status === 'unknown' ? (t.rawStatus || 'غير معروفة') : ticketStatusLabel[t.status]);
export const ticketPriorityLabel: Record<TicketPriority, string> = {high: 'عالية', medium: 'متوسطة', low: 'منخفضة', unknown: 'غير محددة'};
/** Values sent on PATCH — the documented proposal uses these codes (see docs/BACKEND-GAPS.md). */
export const ticketStatusCodes: Record<Exclude<TicketStatus, 'unknown'>, string> = {open: 'open', progress: 'in_progress', closed: 'closed'};

const STATUS: Record<string, TicketStatus> = {
  open: 'open', new: 'open', reopened: 'open', waiting: 'open', pending: 'open',
  in_progress: 'progress', progress: 'progress', waiting_tenant: 'progress', waiting_customer: 'progress', assigned: 'progress', working: 'progress', on_hold: 'progress', answered: 'progress',
  resolved: 'closed', closed: 'closed', done: 'closed', cancelled: 'closed', canceled: 'closed',
};
const PRIORITY: Record<string, TicketPriority> = {high: 'high', urgent: 'high', critical: 'high', medium: 'medium', normal: 'medium', low: 'low'};

function message(x: Raw, i: number): TicketMessage {
  const author = isObj(x.author) ? x.author : isObj(x.user) ? x.user : isObj(x.sender) ? x.sender : undefined;
  const kind = code(pick(x, 'author_type', 'sender_type', 'source', 'from'));
  return {
    id: text(pick(x, 'id', 'message_id')) || `message-${i}`,
    author: text(pick(x, 'author_name', 'sender_name', 'user_name')) || text(author?.name ?? author?.username) || (kind ? kind : 'غير معروف'),
    body: text(pick(x, 'body', 'message', 'content', 'text')),
    createdAt: text(pick(x, 'created_at', 'date', 'sent_at')),
    fromPlatform: bool(pick(x, 'is_staff', 'from_platform', 'is_platform')) === true || kind.startsWith('platform') || ['staff', 'admin', 'support'].includes(kind),
  };
}

export function normalizeTicket(raw: unknown, i = 0): SupportTicket | null {
  const x = toObject(raw, 'ticket');
  if (!x) return null;
  const tenant = isObj(x.tenant) ? x.tenant : isObj(x.company) ? x.company : undefined;
  const assignee = isObj(x.assignee) ? x.assignee : isObj(x.assigned_to) ? x.assigned_to : undefined;
  const rawStatus = code(pick(x, 'status', 'state'));
  const rawPriority = code(pick(x, 'priority', 'severity'));
  return {
    id: text(pick(x, 'id', 'ticket_id')) || `ticket-${i}`,
    number: text(pick(x, 'number', 'ticket_number', 'code', 'reference')),
    subject: text(pick(x, 'subject', 'title')) || 'بدون عنوان',
    body: text(pick(x, 'body', 'description', 'message', 'details', 'content')),
    tenantId: text(pick(x, 'tenant_id', 'company_id')) || text(tenant?.id),
    tenantName: text(pick(x, 'tenant_name', 'company_name')) || text(tenant?.name) || '—',
    status: STATUS[rawStatus] ?? (rawStatus ? 'unknown' : 'open'), rawStatus,
    priority: PRIORITY[rawPriority] ?? 'unknown',
    category: text(pick(x, 'category', 'type', 'topic')),
    assignee: text(pick(x, 'assignee_name', 'assigned_to_name')) || text(assignee?.name ?? assignee?.username) || '',
    createdAt: text(pick(x, 'created_at', 'opened_at', 'date')),
    updatedAt: text(pick(x, 'updated_at', 'last_activity_at', 'last_message_at', 'created_at')),
    messages: toList(pick(x, 'messages', 'replies', 'comments', 'thread') ?? []).filter(isObj).map(message),
  };
}

export function normalizeTickets(raw: unknown): SupportTicket[] {
  return toList(raw, 'tickets').map((x, i) => normalizeTicket(x, i)).filter((x): x is SupportTicket => x !== null);
}

/** /support/tickets/summary → counts; tolerant of {open,in_progress,...}, {by_status:{...}} or [{status,count}]. */
export function normalizeTicketSummary(raw: unknown): TicketSummary {
  const out: TicketSummary = {total: null, open: null, progress: null, closed: null};
  const add = (status: string, n: number | null) => {
    if (n === null) return;
    const s = STATUS[code(status)];
    if (s && s !== 'unknown') out[s] = (out[s] ?? 0) + n;
  };
  if (Array.isArray(raw)) { for (const r of raw) if (isObj(r)) add(text(pick(r, 'status', 'state')), num(pick(r, 'count', 'total'))); }
  else if (isObj(raw)) {
    const by = isObj(raw.by_status) ? raw.by_status : isObj(raw.statuses) ? raw.statuses : isObj(raw.counts) ? raw.counts : raw;
    for (const [k, v] of Object.entries(by)) if (k !== 'total') add(k, num(v));
    out.total = num(pick(raw, 'total', 'total_count', 'count'));
  }
  if (out.total === null && [out.open, out.progress, out.closed].some(v => v !== null)) out.total = (out.open ?? 0) + (out.progress ?? 0) + (out.closed ?? 0);
  return out;
}
