import {useCallback, useEffect, useRef, useState} from 'react';
import {useFeatureService} from '../../../shared/hooks/useFeatureService';
import {auditService} from '../services/audit.service';
import {normalizeAuditLogs, type AuditLog} from '../models/audit.normalize';
import {collectPages} from '../../../shared/api/collectPages';
import {describeApiError, type ApiErrorView} from '../../../shared/api/errors';

/** Live Super Admin audit trail (GET /audit-logs). Filters are applied on the server. */
export function useAuditLogsController({token, canView}: {token: string; canView: boolean}) {
  const api = useFeatureService(auditService, 'audit-logs', ['list']);
  const [rows, setRows] = useState<AuditLog[]>([]);
  const [truncated, setTruncated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiErrorView | null>(null);
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const generation = useRef(0);

  const load = useCallback(async () => {
    if (!canView) return;
    const current = ++generation.current;
    setLoading(true); setError(null);
    try {
      const filters = {q: q.trim() || undefined, from: from || undefined, to: to || undefined};
      const result = await collectPages((p, n) => api.list(token, p, n, filters), normalizeAuditLogs, {perPage: 100, maxPages: 2});
      if (current === generation.current) { setRows(result.items); setTruncated(result.truncated); setPage(1); }
    } catch (e) { if (current === generation.current) setError(describeApiError(e, 'سجل التدقيق')); }
    finally { if (current === generation.current) setLoading(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, canView, q, from, to]);
  // Load on open; filters are applied explicitly with the search button.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void load(); return () => { generation.current++; }; }, [token, canView]);

  const pages = Math.max(1, Math.ceil(rows.length / 20));
  const current = Math.min(page, pages);
  return {rows, visible: rows.slice((current - 1) * 20, current * 20), truncated, loading, error, load, q, setQ, from, setFrom, to, setTo, page: current, pages, setPage};
}
