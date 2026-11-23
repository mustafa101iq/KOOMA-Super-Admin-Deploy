import {AlertTriangle, Building2, PencilLine} from 'lucide-react';
import {useTenantIdentityController} from '../controllers/useTenantIdentityController';
import {TIMEZONES} from '../models/tenant.update';
import {ServiceState} from '../../../shared/ui/ServiceState';
import {Ltr} from '../../../shared/format/index';

/** Company name / phone / time zone — GET and PATCH /tenants/{id}. Suspend/activate stay in the actions menu. */
export function CompanyIdentityPanel({token, companyId, canManage, onChanged}: {token: string; companyId: string; canManage: boolean; onChanged?: () => void}) {
  const c = useTenantIdentityController({token, companyId, canManage, onChanged});
  const d = c.draft, t = c.current;
  const set = (patch: Partial<NonNullable<typeof d>>) => { if (d) { c.setDraft({...d, ...patch}); c.setConfirming(false); } };
  const err = (k: string) => c.fields[k]?.map(m => <small key={m} className="error" role="alert">{m}</small>);
  return <section className="panel kooma-live-panel" dir="rtl" aria-labelledby="company-identity-title">
    <div className="kooma-live-heading"><div><span className="kooma-live-eyebrow">PLATFORM API</span><h2 id="company-identity-title"><Building2 size={20} aria-hidden="true"/> بيانات الشركة</h2><p>الاسم ورقم التواصل والمنطقة الزمنية كما يحفظها الخادم.</p></div>
      {canManage && t && !d && <div className="kooma-live-actions"><button type="button" className="btn light" onClick={c.edit}><PencilLine size={16} aria-hidden="true"/> تعديل البيانات</button></div>}</div>
    {c.error && <ServiceState error={c.error}/>}
    {c.notice && <p role="status" className="kooma-live-success">{c.notice}</p>}
    {t && !d && <div className="admin-fact-grid">
      <div><span>الاسم</span><strong>{t.name || '—'}</strong></div>
      <div><span>رقم التواصل</span><strong><Ltr>{t.phone || '—'}</Ltr></strong></div>
      <div><span>المنطقة الزمنية</span><strong><Ltr>{t.timezone}</Ltr></strong></div>
    </div>}
    {d && <div className="kooma-live-form">
      <label>اسم الشركة<input maxLength={120} value={d.name} onChange={e => set({name: e.target.value})}/>{err('name')}</label>
      <label>رقم التواصل<input dir="ltr" inputMode="tel" maxLength={16} value={d.phone} onChange={e => set({phone: e.target.value})}/>{err('phone')}</label>
      <label>المنطقة الزمنية<select dir="ltr" value={d.timezone} onChange={e => set({timezone: e.target.value})}>{!TIMEZONES.includes(d.timezone) && <option value={d.timezone}>{d.timezone}</option>}{TIMEZONES.map(z => <option key={z} value={z}>{z}</option>)}</select>{err('timezone')}</label>
      {c.formError && <p role="alert" className="kooma-live-error">{c.formError}</p>}
      {c.confirming && <p className="demo-warning"><AlertTriangle size={16} aria-hidden="true"/> سيتغير الاسم أو الرقم أو التوقيت لدى الشركة وتطبيقها فوراً (PATCH).</p>}
      <div className="kooma-live-actions"><button type="button" className="btn light" disabled={c.busy} onClick={c.cancel}>إلغاء</button>
        {c.confirming ? <button type="button" className="btn blue" disabled={c.busy} onClick={() => void c.save()}>{c.busy ? 'جارٍ الحفظ...' : 'تأكيد التعديل'}</button>
          : <button type="button" className="btn blue" disabled={c.busy} onClick={c.review}>مراجعة التعديل</button>}</div>
    </div>}
  </section>;
}
