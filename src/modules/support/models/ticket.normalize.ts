import {bool, code, isObj, num, pick, text, toList, toObject, type Raw} from '../../../shared/api/normalize';

export type TicketStatus = 'open' | 'progress' | 'closed' | 'unknown';
export type TicketPriority = 'high' | 'medium' | 'low' | 'unknown';
/** The five real server statuses; PATCH accepts all of them. */
export type TicketState = 'open' | 'in_progress' | 'waiting_tenant' | 'resolved' | 'closed';
export const TICKET_STATES: TicketState[] = ['open', 'in_progress', 'waiting_tenant', 'resolved', 'closed'];
export const ticketStateLabel: Record<TicketState, string> = {open: 'مفتوحة', in_progress: 'قيد المعالجة', waiting_tenant: 'بانتظار رد الشركة', resolved: 'محلولة', closed: 'مغلقة'};
/** Real priorities: low, normal, high, urgent. */
export type TicketPriorityLevel = 'low' | 'normal' | 'high' | 'urgent';
export const ticketPriorityLevelLabel: Record<TicketPriorityLevel, string> = {low: 'منخفضة', normal: 'عادية', high: 'عالية', urgent: 'عاجلة'};
/** Agents cannot reply on resolved/closed tickets. */
export const canReplyInState = (state: TicketState | null) => state !== 'resolved' && state !== 'closed';
export interface TicketMessage { id: string; author: string; body: string; createdAt: string; fromPlatform: boolean }
export interface SupportTicket {
  id: string; number: string; subject: string; body: string;
  tenantId: string; tenantName: string;
  status: TicketStatus; rawStatus: string;
  /** Exact server status (null when the server sent something unknown). */
  state: TicketState | null;
  priority: TicketPriority;
  priorityLevel: TicketPriorityLevel | null; category: string; assignee: string;
  /** assigned_to_platform_user_id (empty when unassigned). */
  assigneeId: string;
  createdAt: string; updatedAt: string;
  messages: TicketMessage[];
}
export interface TicketSummary { total: number | null; open: number | null; progress: number | null; closed: number | null; byState?: Partial<Record<TicketState, number>> }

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
const STATE: Record<string, TicketState> = {
  open: 'open', new: 'open', reopened: 'open',
  in_progress: 'in_progress', progress: 'in_progress', assigned: 'in_progress', working: 'in_progress',
  waiting_tenant: 'waiting_tenant', waiting_customer: 'waiting_tenant', waiting: 'waiting_tenant', pending: 'waiting_tenant', on_hold: 'waiting_tenant', answered: 'waiting_tenant',
  resolved: 'resolved', done: 'resolved',
  closed: 'closed', cancelled: 'closed', canceled: 'closed',
};
export const toTicketState = (raw: unknown): TicketState | null => STATE[code(raw)] ?? null;
const LEVEL: Record<string, TicketPriorityLevel> = {low: 'low', normal: 'normal', medium: 'normal', high: 'high', urgent: 'urgent', critical: 'urgent'};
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
    state: rawStatus ? toTicketState(rawStatus) : 'open',
    priority: PRIORITY[rawPriority] ?? 'unknown',
    priorityLevel: LEVEL[rawPriority] ?? null,
    category: text(pick(x, 'category', 'type', 'topic')),
    assignee: text(pick(x, 'assignee_name', 'assigned_to_name', 'assigned_to_platform_user_name')) || text(assignee?.name ?? assignee?.username) || '',
    assigneeId: text(pick(x, 'assigned_to_platform_user_id', 'assignee_id')) || text(assignee?.id),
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
    const st = STATE[code(status)];
    if (st) out.byState = {...out.byState, [st]: (out.byState?.[st] ?? 0) + n};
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

/** Hub event "support.message.created" (snake_case payload). Returns null when malformed. */
export interface TicketMessageEvent { ticketId: string; state: TicketState | null; rawStatus: string; updatedAt: string; message: TicketMessage }
export function normalizeMessageEvent(raw: unknown): TicketMessageEvent | null {
  if (!isObj(raw)) return null;
  const ticketId = text(pick(raw, 'ticket_id', 'ticketId'));
  const m = isObj(raw.message) ? raw.message : null;
  if (!ticketId || !m || !text(pick(m, 'id'))) return null;
  const rawStatus = code(pick(raw, 'ticket_status', 'ticketStatus'));
  return {ticketId, rawStatus, state: rawStatus ? toTicketState(rawStatus) : null, updatedAt: text(pick(raw, 'ticket_updated_at', 'ticketUpdatedAt')), message: message(m, 0)};
}
/** REST result of POST /support/tickets/{id}/messages → the created message when it can be read. */
export function normalizeCreatedMessage(raw: unknown): TicketMessage | null {
  const m = isObj(raw) && isObj(raw.message) ? raw.message : raw;
  return isObj(m) && text(pick(m, 'id')) ? message(m, 0) : null;
}
/** Appends a message unless its id is already present (REST result and hub echo share the id). */
export function appendMessage(list: TicketMessage[], m: TicketMessage): TicketMessage[] {
  return list.some(x => x.id === m.id) ? list : [...list, m];
}
