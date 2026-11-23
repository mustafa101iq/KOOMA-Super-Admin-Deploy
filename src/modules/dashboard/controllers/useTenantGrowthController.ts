import {useCallback, useEffect, useRef, useState} from 'react';
import {useFeatureService} from '../../../shared/hooks/useFeatureService';
import {tenantGrowthService} from '../services/tenantGrowth.service';
import {normalizeTenantGrowth, type GrowthPeriod, type GrowthRow} from '../models/tenantGrowth.normalize';
import {describeApiError, type ApiErrorView} from '../../../shared/api/errors';

/** New companies per bucket for the chosen period (GET /stats/tenants?period=). Read-only. */
export function useTenantGrowthController(token: string) {
  const api = useFeatureService(tenantGrowthService, 'tenant-growth', ['tenants']);
  const [period, setPeriod] = useState<GrowthPeriod>('month');
  const [rows, setRows] = useState<GrowthRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiErrorView | null>(null);
  const generation = useRef(0);
  const load = useCallback(async () => {
    const current = ++generation.current;
    setLoading(true); setError(null);
    try { const r = normalizeTenantGrowth(await api.tenants(token, period)); if (current === generation.current) setRows(r); }
    catch (e) { if (current === generation.current) setError(describeApiError(e, 'إحصاءات نمو الشركات')); }
    finally { if (current === generation.current) setLoading(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, period]);
  useEffect(() => { void load(); return () => { generation.current++; }; }, [load]);
  const total = rows.reduce((s, r) => s + r.count, 0);
  const max = Math.max(1, ...rows.map(r => r.count));
  return {period, setPeriod, rows, loading, error, total, max, load};
}
