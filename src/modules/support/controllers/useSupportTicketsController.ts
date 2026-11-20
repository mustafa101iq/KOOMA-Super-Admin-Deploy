import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {useFeatureService} from '../../../shared/hooks/useFeatureService';
import {supportService} from '../services/support.service';
import {normalizeTicket, normalizeTicketSummary, normalizeTickets, ticketStatusCodes, type SupportTicket, type TicketStatus, type TicketSummary} from '../models/ticket.normalize';
import {collectPages} from '../../../shared/api/collectPages';
import {describeApiError, type ApiErrorView} from '../../../shared/api/errors';
import {PlatformApiError, validationFields} from '../../../core/api/apiClient';

export function useSupportTicketsController({token}: {token: string}) {
  const api = useFeatureService(supportService, 'support', ['list', 'summary', 'get']);
  const [items, setItems] = useState<SupportTicket[]>([]);
  const [summary, setSummary] = useState<TicketSummary | null>(null);
  const [truncated, setTruncated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiErrorView | null>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | TicketStatus>('all');
  const [selected, setSelected] = useState<SupportTicket | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<ApiErrorView | null>(null);
  const [reply, setReply] = useState('');
  const [status, setStatus] = useState<Exclude<TicketStatus, 'unknown'> | ''>('');
  const [busy, setBusy] = useState<'' | 'reply' | 'status'>('');
  const [formError, setFormError] = useState('');
  const [fields, setFields] = useState<Record<string, string[]>>({});
  const [notice, setNotice] = useState('');
  const generation = useRef(0);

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

  const refreshDetail = useCallback(async (ticket: SupportTicket) => {
    setDetailLoading(true); setDetailError(null);
    try {
      const full = normalizeTicket(await api.get(token, ticket.id));
      if (full) setSelected(prev => prev && prev.id === ticket.id ? {...ticket, ...full, tenantName: full.tenantName !== '—' ? full.tenantName : ticket.tenantName} : prev);
    } catch (e) { setDetailError(describeApiError(e, 'تفاصيل التذكرة')); }
    finally { setDetailLoading(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  function open(ticket: SupportTicket) {
    setSelected(ticket); setReply(''); setFormError(''); setFields({}); setNotice('');
    setStatus(ticket.status === 'unknown' ? '' : ticket.status);
    void refreshDetail(ticket);
  }
  function close() { if (!busy) setSelected(null); }

  async function sendReply() {
    if (!selected || busy) return;
    const body = reply.trim();
    if (body.length < 2) { setFormError('اكتبي نص الرد أولاً.'); return; }
    if (body.length > 4000) { setFormError('الرد طويل جداً (الحد 4,000 حرف).'); return; }
    setBusy('reply'); setFormError(''); setFields({});
    try {
      await api.reply(token, selected.id, body);
      setReply(''); setNotice('أُرسل الرد إلى الشركة عبر الخادم.');
      await refreshDetail(selected);
    } catch (e) {
      const v = describeApiError(e, 'الرد على التذاكر'); setFormError(`${v.title}: ${v.message}`);
      if (e instanceof PlatformApiError) setFields(validationFields(e.details));
    } finally { setBusy(''); }
  }

  async function saveStatus() {
    if (!selected || busy || !status || status === selected.status) return;
    setBusy('status'); setFormError(''); setFields({});
    try {
      await api.update(token, selected.id, {status: ticketStatusCodes[status]});
      setNotice('حُدّثت حالة التذكرة على الخادم.');
      setSelected(prev => prev ? {...prev, status} : prev);
      await load();
    } catch (e) {
      const v = describeApiError(e, 'تحديث التذاكر'); setFormError(`${v.title}: ${v.message}`);
      if (e instanceof PlatformApiError) setFields(validationFields(e.details));
    } finally { setBusy(''); }
  }

  const counts = useMemo(() => {
    const local = {all: items.length, open: 0, progress: 0, closed: 0};
    for (const t of items) if (t.status !== 'unknown') local[t.status]++;
    // Prefer server summary when it is complete (list may be capped).
    return {
      all: summary?.total ?? local.all,
      open: summary?.open ?? local.open,
      progress: summary?.progress ?? local.progress,
      closed: summary?.closed ?? local.closed,
    };
  }, [items, summary]);

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    return items.filter(t => (filter === 'all' || t.status === filter) && `${t.subject} ${t.tenantName} ${t.number} ${t.id}`.toLocaleLowerCase().includes(q));
  }, [items, filter, query]);

  return {items, filtered, counts, truncated, loading, error, load, query, setQuery, filter, setFilter,
    selected, open, close, detailLoading, detailError, reply, setReply, status, setStatus, busy, sendReply, saveStatus, formError, fields, notice};
}
