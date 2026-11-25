import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {useFeatureService} from '../../../shared/hooks/useFeatureService';
import {supportService} from '../services/support.service';
import {createSupportRealtime, type RealtimeState} from '../services/supportRealtime';
import {connectSupportHub} from '../../../core/realtime/supportHub';
import {appendMessage, canReplyInState, normalizeCreatedMessage, normalizeTicket, normalizeTicketSummary, normalizeTickets, TICKET_STATES, toTicketState,
  type SupportTicket, type TicketMessageEvent, type TicketState, type TicketSummary} from '../models/ticket.normalize';
import {collectPages} from '../../../shared/api/collectPages';
import type {TicketPriorityLevel} from '../models/ticket.normalize';
import {blankTicketDraft, buildCreateTicketRequest, type TicketCreateDraft} from '../models/ticket.request';
import {describeApiError, type ApiErrorView} from '../../../shared/api/errors';
import {PlatformApiError, validationFields} from '../../../core/api/apiClient';
import {normalizeTicketContact, type TicketContact} from '../models/ticket.contact';

export type {RealtimeState} from '../services/supportRealtime';
const GROUP: Record<TicketState, SupportTicket['status']> = {open: 'open', in_progress: 'progress', waiting_tenant: 'progress', resolved: 'closed', closed: 'closed'};

/**
 * Support desk. Read + realtime: managePlatformSupport or viewTenants (route level).
 * Reply / status change: managePlatformSupport only (`canManage`).
 */
export function useSupportTicketsController({token, canManage = false}: {token: string; canManage?: boolean}) {
  const api = useFeatureService(supportService, 'support', ['list', 'summary', 'get']);
  const [items, setItems] = useState<SupportTicket[]>([]);
  const [summary, setSummary] = useState<TicketSummary | null>(null);
  const [truncated, setTruncated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiErrorView | null>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | TicketState>('all');
  const [selected, setSelected] = useState<SupportTicket | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<ApiErrorView | null>(null);
  const [reply, setReply] = useState('');
  const [status, setStatus] = useState<TicketState | ''>('');
  const [busy, setBusy] = useState<'' | 'reply' | 'status'>('');
  const [formError, setFormError] = useState('');
  const [fields, setFields] = useState<Record<string, string[]>>({});
  const [notice, setNotice] = useState('');
  const [hubState, setHubState] = useState<RealtimeState>('idle');
  const [createDraft, setCreateDraft] = useState<TicketCreateDraft | null>(null);
  const [createConfirm, setCreateConfirm] = useState(false);
  // Assignment + priority (PATCH assigned_to_platform_user_id / clear_assignee / priority).
  const [agents, setAgents] = useState<{id: string; name: string; phone: string}[]>([]);
  // Company contact for the open ticket: GET /tenants/{id}, read-only, cached per tenant id.
  const [contact, setContact] = useState<TicketContact | null>(null);
  const [contactState, setContactState] = useState<'idle' | 'loading' | 'error'>('idle');
  const contactCache = useRef(new Map<string, TicketContact>());
  const [assignee, setAssignee] = useState('');
  const [priority, setPriority] = useState<TicketPriorityLevel | ''>('');
  const generation = useRef(0);
  const tokenRef = useRef(token);
  useEffect(() => { tokenRef.current = token; }, [token]);
  const selectedRef = useRef<SupportTicket | null>(null);
  useEffect(() => { selectedRef.current = selected; }, [selected]);

  const load = useCallback(async () => {
    const current = ++generation.current;
    setLoading(true); setError(null);
    try {
      const [list, sum] = await Promise.all([
        collectPages((page, perPage) => api.list(token, page, perPage), raw => normalizeTickets(raw)),
        // Summary is optional: a failure there must not hide the list.
        api.summary(token).then(normalizeTicketSummary).catch(() => null),
      ]);
      if (current === generation.current) { setItems(list.items); setTruncated(list.truncated); setSummary(sum); }
    } catch (e) { if (current === generation.current) setError(describeApiError(e, 'خدمة تذاكر الدعم')); }
    finally { if (current === generation.current) setLoading(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);
  useEffect(() => { void load(); return () => { generation.current++; }; }, [load]);

  const realtime = useRef<ReturnType<typeof createSupportRealtime> | null>(null);
  const refreshDetail = useCallback(async (ticket: SupportTicket) => {
    setDetailLoading(true); setDetailError(null);
    try {
      const full = normalizeTicket(await api.get(tokenRef.current, ticket.id));
      if (full) setSelected(prev => prev && prev.id === ticket.id ? {...ticket, ...full, tenantName: full.tenantName !== '—' ? full.tenantName : ticket.tenantName} : prev);
      // Join the hub group only after the ticket loaded successfully.
      if (selectedRef.current?.id === ticket.id || !selectedRef.current) void realtime.current?.watch(ticket.id);
    } catch (e) { setDetailError(describeApiError(e, 'تفاصيل التذكرة')); }
    finally { setDetailLoading(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const refreshDetailRef = useRef(refreshDetail);
  useEffect(() => { refreshDetailRef.current = refreshDetail; }, [refreshDetail]);

  /** Hub event for the open ticket: append by id (dedupe) and take the server's status/updated_at. */
  const applyEvent = useCallback((event: TicketMessageEvent) => {
    setSelected(prev => {
      if (!prev || prev.id !== event.ticketId) return prev;
      const state = event.state ?? prev.state;
      return {...prev, messages: appendMessage(prev.messages, event.message), state,
        rawStatus: event.rawStatus || prev.rawStatus, status: state ? GROUP[state] : prev.status, updatedAt: event.updatedAt || prev.updatedAt};
    });
    if (event.state) setItems(prev => prev.map(t => t.id === event.ticketId ? {...t, state: event.state, rawStatus: event.rawStatus, status: GROUP[event.state!], updatedAt: event.updatedAt || t.updatedAt} : t));
  }, []);

  useEffect(() => {
    const rt = createSupportRealtime({
      connect: () => connectSupportHub(() => tokenRef.current),
      onMessage: applyEvent,
      onState: setHubState,
      onResync: id => { const t = selectedRef.current; if (t && t.id === id) void refreshDetailRef.current(t); },
    });
    realtime.current = rt;
    return () => { realtime.current = null; void rt.dispose(); };
  }, [applyEvent]);

  // Staff list for the assignee picker (only for agents who can manage tickets).
  useEffect(() => {
    if (!canManage) return;
    let alive = true;
    api.staff(tokenRef.current).then(list => { if (alive) setAgents((list as {id: string; name: string; phone?: string; active?: boolean}[]).filter(s => s.active !== false).map(s => ({id: s.id, name: s.name, phone: s.phone ?? ''}))); }).catch(() => { /* picker stays empty; PATCH still guarded */ });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canManage]);

  function open(ticket: SupportTicket) {
    setSelected(ticket); selectedRef.current = ticket; setReply(''); setFormError(''); setFields({}); setNotice('');
    setStatus(ticket.state ?? '');
    setAssignee(ticket.assigneeId); setPriority(ticket.priorityLevel ?? '');
    void refreshDetail(ticket);
    void loadContact(ticket.tenantId);
  }

  /** Company phone/owner for the ticket. Cached: reopening a ticket of the same company makes no request. */
  async function loadContact(tenantId: string) {
    if (!tenantId) { setContact(null); setContactState('idle'); return; }
    const cached = contactCache.current.get(tenantId);
    if (cached) { setContact(cached); setContactState('idle'); return; }
    setContact(null); setContactState('loading');
    try {
      const c = normalizeTicketContact(await api.tenant(tokenRef.current, tenantId), tenantId);
      if (c) contactCache.current.set(tenantId, c);
      if (selectedRef.current?.tenantId === tenantId) { setContact(c); setContactState(c ? 'idle' : 'error'); }
    } catch { if (selectedRef.current?.tenantId === tenantId) setContactState('error'); }
  }
  function close() { if (!busy) { setSelected(null); selectedRef.current = null; void realtime.current?.watch(null); } }

  async function sendReply() {
    if (!selected || busy || !canManage) return;
    if (!canReplyInState(selected.state)) { setFormError('لا يمكن الرد على تذكرة محلولة أو مغلقة. غيّر حالتها أولاً.'); return; }
    const body = reply.trim();
    if (body.length < 2) { setFormError('اكتب نص الرد أولاً.'); return; }
    if (body.length > 4000) { setFormError('الرد طويل جداً (الحد 4,000 حرف).'); return; }
    setBusy('reply'); setFormError(''); setFields({});
    try {
      const created = normalizeCreatedMessage(await api.reply(tokenRef.current, selected.id, body));
      setReply(''); setNotice('أُرسل الرد إلى الشركة عبر الخادم.');
      // Append the REST result immediately; the hub echo with the same id is ignored.
      if (created) setSelected(prev => prev && prev.id === selected.id ? {...prev, messages: appendMessage(prev.messages, created)} : prev);
      else await refreshDetail(selected);
    } catch (e) {
      const v = describeApiError(e, 'الرد على التذاكر'); setFormError(`${v.title}: ${v.message}`);
      if (e instanceof PlatformApiError) setFields(validationFields(e.details));
    } finally { setBusy(''); }
  }

  /** Assignment and priority in one PATCH with only the changed fields. */
  async function saveAssignment() {
    if (!selected || busy || !canManage) return;
    const patch: {priority?: string; assigned_to_platform_user_id?: string; clear_assignee?: boolean} = {};
    if (priority && priority !== selected.priorityLevel) patch.priority = priority;
    if (assignee !== selected.assigneeId) { if (assignee) patch.assigned_to_platform_user_id = assignee; else patch.clear_assignee = true; }
    if (!Object.keys(patch).length) return;
    setBusy('status'); setFormError(''); setFields({});
    try {
      await api.update(tokenRef.current, selected.id, patch);
      const name = agents.find(a => a.id === assignee)?.name ?? '';
      setSelected(prev => prev ? {...prev, assigneeId: assignee, assignee: assignee ? name : '', priorityLevel: (priority || prev.priorityLevel) as TicketPriorityLevel | null} : prev);
      setNotice('حُدّث المسؤول والأولوية على الخادم.');
      await load();
    } catch (e) {
      const v = describeApiError(e, 'إسناد التذاكر'); setFormError(`${v.title}: ${v.message}`);
      if (e instanceof PlatformApiError) setFields(validationFields(e.details));
    } finally { setBusy(''); }
  }

  async function saveStatus() {
    if (!selected || busy || !canManage || !status || status === selected.state) return;
    setBusy('status'); setFormError(''); setFields({});
    try {
      await api.update(tokenRef.current, selected.id, {status});
      setNotice('حُدّثت حالة التذكرة على الخادم.');
      setSelected(prev => prev ? {...prev, state: status, rawStatus: status, status: GROUP[status]} : prev);
      await load();
    } catch (e) {
      const v = describeApiError(e, 'تحديث التذاكر'); setFormError(`${v.title}: ${v.message}`);
      if (e instanceof PlatformApiError) setFields(validationFields(e.details));
    } finally { setBusy(''); }
  }

  function openCreate() { if (!canManage) return; setCreateDraft(blankTicketDraft()); setCreateConfirm(false); setFormError(''); setFields({}); }
  function closeCreate() { if (!busy) { setCreateDraft(null); setCreateConfirm(false); } }
  /** POST /support/tickets (a real ticket visible to the company); then open it when the response is readable. */
  async function submitCreate() {
    if (!createDraft || busy || !canManage) return;
    const built = buildCreateTicketRequest(createDraft);
    if (!built.ok) { setFormError(built.message); setFields({[built.field]: [built.message]}); return; }
    if (!createConfirm) { setFormError('أكّد فتح التذكرة على الخادم أولاً.'); return; }
    setBusy('reply'); setFormError(''); setFields({});
    try {
      const created = normalizeTicket(await api.create(tokenRef.current, built.request));
      setCreateDraft(null); setCreateConfirm(false); setNotice('فُتحت التذكرة على الخادم.');
      await load();
      if (created && created.id && !created.id.startsWith('ticket-')) open(created);
    } catch (e) {
      const v = describeApiError(e, 'فتح التذاكر'); setFormError(`${v.title}: ${v.message}`);
      if (e instanceof PlatformApiError) setFields(validationFields(e.details));
    } finally { setBusy(''); }
  }

  const counts = useMemo(() => {
    const local: Record<'all' | TicketState, number> = {all: items.length, open: 0, in_progress: 0, waiting_tenant: 0, resolved: 0, closed: 0};
    for (const t of items) if (t.state) local[t.state]++;
    // Prefer the server summary (the list may be capped).
    const out = {...local, all: summary?.total ?? local.all};
    for (const s of TICKET_STATES) if (summary?.byState?.[s] !== undefined) out[s] = summary.byState[s]!;
    return out;
  }, [items, summary]);

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    return items.filter(t => (filter === 'all' || t.state === filter) && `${t.subject} ${t.tenantName} ${t.number} ${t.id}`.toLocaleLowerCase().includes(q));
  }, [items, filter, query]);

  return {items, filtered, counts, truncated, loading, error, load, query, setQuery, filter, setFilter,
    selected, open, close, detailLoading, detailError, reply, setReply, status, setStatus, busy, sendReply, saveStatus, formError, fields, notice,
    hubState, canManage, agents, contact, contactState, retryContact: () => { if (selected) void loadContact(selected.tenantId); },
    assigneePhone: (selected && agents.find(a => a.id === selected.assigneeId)?.phone) || '', assignee, setAssignee, priority, setPriority, saveAssignment,
    assignmentChanged: !!selected && ((!!priority && priority !== selected.priorityLevel) || assignee !== selected.assigneeId), createDraft, setCreateDraft, createConfirm, setCreateConfirm, openCreate, closeCreate, submitCreate, canReply: !!selected && canManage && canReplyInState(selected.state), toTicketState};
}
