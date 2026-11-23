import {useCallback, useEffect, useRef, useState} from 'react';
import {useFeatureService} from '../../../shared/hooks/useFeatureService';
import {appVersionService} from '../services/appVersion.service';
import {buildAppVersionRequest, draftFrom, normalizeAppVersions, type AppVersionConfig, type AppVersionDraft} from '../models/appVersion.normalize';
import {describeApiError, type ApiErrorView} from '../../../shared/api/errors';
import {PlatformApiError, validationFields} from '../../../core/api/apiClient';
import type {AppVersionConfigInput} from '../../../core/api/features.live';

/** Agent app version policy. Reads are safe; saving (PUT) is a real change for every agent app. */
export function useAppVersionController({token}: {token: string}) {
  const api = useFeatureService(appVersionService, 'app-version', ['list', 'get']);
  const [items, setItems] = useState<AppVersionConfig[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiErrorView | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<AppVersionDraft | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const [fields, setFields] = useState<Record<string, string[]>>({});
  const [notice, setNotice] = useState('');
  const generation = useRef(0);

  const load = useCallback(async () => {
    const current = ++generation.current;
    setLoading(true); setError(null);
    try { const rows = normalizeAppVersions(await api.list(token)); if (current === generation.current) setItems(rows); }
    catch (e) { if (current === generation.current) setError(describeApiError(e, 'إعدادات إصدار التطبيق')); }
    finally { if (current === generation.current) setLoading(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);
  useEffect(() => { void load(); return () => { generation.current++; }; }, [load]);

  function edit(c: AppVersionConfig) { setEditing(c.platform); setDraft(draftFrom(c)); setConfirming(false); setFormError(''); setFields({}); setNotice(''); }
  function cancel() { if (!busy) { setEditing(null); setDraft(null); setConfirming(false); } }
  function review() { if (!draft) return; const b = buildAppVersionRequest(draft); if (!b.ok) { setFormError(b.message); return; } setFormError(''); setConfirming(true); }
  async function save() {
    if (!editing || !draft || busy) return;
    const b = buildAppVersionRequest(draft); if (!b.ok) { setFormError(b.message); setConfirming(false); return; }
    setBusy(true); setFormError(''); setFields({});
    try {
      await api.update(token, editing, b.request as unknown as AppVersionConfigInput);
      setNotice(`حُفظت سياسة الإصدار لمنصة ${editing}.`); setEditing(null); setDraft(null); setConfirming(false);
      await load();
    } catch (e) {
      const v = describeApiError(e, 'تحديث إصدار التطبيق'); setFormError(`${v.title}: ${v.message}`); setConfirming(false);
      if (e instanceof PlatformApiError) setFields(validationFields(e.details));
    } finally { setBusy(false); }
  }
  return {items, loading, error, load, editing, draft, setDraft, confirming, setConfirming, busy, formError, fields, notice, edit, cancel, review, save};
}
