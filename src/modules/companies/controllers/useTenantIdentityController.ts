import {useCallback, useEffect, useRef, useState} from 'react';
import {useFeatureService} from '../../../shared/hooks/useFeatureService';
import {tenantIdentityService} from '../services/tenantIdentity.service';
import {buildTenantPatch, normalizeTenantIdentity, type TenantIdentity} from '../models/tenant.update';
import {describeApiError, type ApiErrorView} from '../../../shared/api/errors';
import {PlatformApiError, validationFields} from '../../../core/api/apiClient';

/** Read GET /tenants/{id}; save changed identity fields with PATCH after confirmation. */
export function useTenantIdentityController({token, companyId, canManage, onChanged}: {token: string; companyId: string; canManage: boolean; onChanged?: () => void}) {
  const api = useFeatureService(tenantIdentityService, 'tenant-identity', ['tenant']);
  const [current, setCurrent] = useState<TenantIdentity | null>(null);
  const [error, setError] = useState<ApiErrorView | null>(null);
  const [draft, setDraft] = useState<TenantIdentity | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const [fields, setFields] = useState<Record<string, string[]>>({});
  const [notice, setNotice] = useState('');
  const generation = useRef(0);
  const load = useCallback(async () => {
    const g = ++generation.current; setError(null);
    try { const t = normalizeTenantIdentity(await api.tenant(token, companyId)); if (g === generation.current) setCurrent(t); }
    catch (e) { if (g === generation.current) setError(describeApiError(e, 'بيانات الشركة')); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, companyId]);
  useEffect(() => { void load(); return () => { generation.current++; }; }, [load]);

  function edit() { if (current && canManage) { setDraft({...current}); setConfirming(false); setFormError(''); setFields({}); setNotice(''); } }
  function cancel() { if (!busy) { setDraft(null); setConfirming(false); } }
  function review() {
    if (!draft || !current) return;
    const b = buildTenantPatch(draft, current);
    if (!b.ok) { setFormError(b.message); setFields(b.field ? {[b.field]: [b.message]} : {}); return; }
    setFormError(''); setFields({}); setConfirming(true);
  }
  async function save() {
    if (!draft || !current || busy || !canManage) return;
    const b = buildTenantPatch(draft, current); if (!b.ok) { setFormError(b.message); setConfirming(false); return; }
    setBusy(true); setFormError('');
    try {
      await api.updateTenant(token, companyId, b.patch);
      setNotice('حُدّثت بيانات الشركة على الخادم.'); setDraft(null); setConfirming(false);
      await load(); onChanged?.();
    } catch (e) {
      const v = describeApiError(e, 'تعديل بيانات الشركة'); setFormError(`${v.title}: ${v.message}`); setConfirming(false);
      if (e instanceof PlatformApiError) setFields(validationFields(e.details));
    } finally { setBusy(false); }
  }
  return {current, error, draft, setDraft, confirming, setConfirming, busy, formError, fields, notice, edit, cancel, review, save};
}
