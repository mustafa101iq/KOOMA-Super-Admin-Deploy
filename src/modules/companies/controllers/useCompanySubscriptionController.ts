import {useCallback, useEffect, useRef, useState} from 'react';
import {useFeatureService} from '../../../shared/hooks/useFeatureService';
import {subscriptionService} from '../services/subscription.service';
import {buildSubscriptionPatch, normalizeSubscription, normalizeTenantStats, subscriptionDraftFrom, type SubscriptionDraft, type TenantSubscription, type TenantUsageStats} from '../models/subscription.normalize';
import {describeApiError, type ApiErrorView} from '../../../shared/api/errors';
import {PlatformApiError, validationFields} from '../../../core/api/apiClient';

/** Company subscription (GET/PATCH /tenants/{id}/subscription) + usage (GET /tenants/{id}/stats). */
export function useCompanySubscriptionController({token, companyId, canManage, onChanged}: {token: string; companyId: string; canManage: boolean; onChanged?: () => void}) {
  const api = useFeatureService(subscriptionService, 'tenant-subscription', ['subscription', 'stats']);
  const [sub, setSub] = useState<TenantSubscription | null>(null);
  const [stats, setStats] = useState<TenantUsageStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiErrorView | null>(null);
  const [statsError, setStatsError] = useState<ApiErrorView | null>(null);
  const [draft, setDraft] = useState<SubscriptionDraft | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const [fields, setFields] = useState<Record<string, string[]>>({});
  const [notice, setNotice] = useState('');
  const generation = useRef(0);

  const load = useCallback(async () => {
    const current = ++generation.current;
    setLoading(true); setError(null); setStatsError(null);
    const [s, st] = await Promise.allSettled([api.subscription(token, companyId), api.stats(token, companyId)]);
    if (current !== generation.current) return;
    if (s.status === 'fulfilled') setSub(normalizeSubscription(s.value)); else setError(describeApiError(s.reason, 'اشتراك الشركة'));
    if (st.status === 'fulfilled') setStats(normalizeTenantStats(st.value)); else setStatsError(describeApiError(st.reason, 'إحصاءات الشركة'));
    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, companyId]);
  useEffect(() => { void load(); return () => { generation.current++; }; }, [load]);

  function edit() { if (sub && canManage) { setDraft(subscriptionDraftFrom(sub)); setConfirming(false); setFormError(''); setFields({}); setNotice(''); } }
  function cancel() { if (!busy) { setDraft(null); setConfirming(false); } }
  function review() { if (!draft || !sub) return; const b = buildSubscriptionPatch(draft, sub); if (!b.ok) { setFormError(b.message); return; } setFormError(''); setConfirming(true); }
  async function save() {
    if (!draft || !sub || busy || !canManage) return;
    const b = buildSubscriptionPatch(draft, sub); if (!b.ok) { setFormError(b.message); setConfirming(false); return; }
    setBusy(true); setFormError(''); setFields({});
    try {
      await api.updateSubscription(token, companyId, b.patch);
      setNotice('حُدّث اشتراك الشركة على الخادم.'); setDraft(null); setConfirming(false);
      await load(); onChanged?.();
    } catch (e) {
      const v = describeApiError(e, 'تعديل الاشتراك'); setFormError(`${v.title}: ${v.message}`); setConfirming(false);
      if (e instanceof PlatformApiError) setFields(validationFields(e.details));
    } finally { setBusy(false); }
  }
  return {sub, stats, loading, error, statsError, load, draft, setDraft, confirming, setConfirming, busy, formError, fields, notice, edit, cancel, review, save};
}
