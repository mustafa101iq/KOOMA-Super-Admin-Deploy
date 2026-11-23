import {AlertTriangle, CalendarClock, PencilLine, RefreshCcw} from 'lucide-react';
import {useCompanySubscriptionController} from '../controllers/useCompanySubscriptionController';
import {SUBSCRIPTION_STATUSES, subscriptionStatusLabel} from '../models/subscription.normalize';
import {ServiceState} from '../../../shared/ui/ServiceState';
import {Count, DateText, Ltr, Money, Percent, Ratio} from '../../../shared/format/index';

/** Live subscription detail + usage for one company; PATCH after an explicit confirmation. */
export function CompanySubscriptionPanel({token, companyId, canManage, plans, onChanged}: {token: string; companyId: string; canManage: boolean; plans: {id: string; name: string}[]; onChanged?: () => void}) {
  const c = useCompanySubscriptionController({token, companyId, canManage, onChanged});
  const s = c.sub, st = c.stats, d = c.draft;
  const set = (patch: Partial<NonNullable<typeof d>>) => { if (d) { c.setDraft({...d, ...patch}); c.setConfirming(false); } };
  return <section className="panel kooma-live-panel" dir="rtl" aria-labelledby="company-sub-title">
    <div className="kooma-live-heading"><div><span className="kooma-live-eyebrow">PLATFORM API</span><h2 id="company-sub-title"><CalendarClock size={20} aria-hidden="true"/> اشتراك الشركة والاستخدام</h2><p>مباشرة من الخادم: GET /tenants/{'{id}'}/subscription و /stats.</p></div>
      <div className="kooma-live-actions">
        <button type="button" className="btn light" disabled={c.loading || c.busy} onClick={() => void c.load()}><RefreshCcw size={16} aria-hidden="true"/> تحديث</button>
        {canManage && s && !d && <button type="button" className="btn blue" onClick={c.edit}><PencilLine size={16} aria-hidden="true"/> تعديل الاشتراك</button>}
      </div></div>
    {c.loading && <p role="status" className="kooma-live-muted">جارٍ التحميل...</p>}
    {c.error && <ServiceState error={c.error} onRetry={() => void c.load()} busy={c.loading}/>}
    {c.notice && <p role="status" className="kooma-live-success">{c.notice}</p>}
    {s && <div className="admin-fact-grid">
      <div><span>الباقة</span><strong>{s.planName || <Ltr>{s.planId || '—'}</Ltr>}</strong></div>
      <div><span>الحالة</span><strong>{subscriptionStatusLabel[s.status] ?? (s.status || '—')}</strong></div>
      <div><span>السعر الشهري</span><strong><Money value={s.monthlyPrice}/></strong></div>
      <div><span>البداية</span><strong><DateText value={s.startsAt}/></strong></div>
      <div><span>الانتهاء</span><strong><DateText value={s.endsAt}/></strong></div>
      <div><span>المشتركون</span><strong><Ratio used={s.subscribersUsed} total={s.subscriberLimit}/></strong></div>
      <div><span>الأبراج</span><strong><Ratio used={s.towersUsed} total={s.towerLimit}/></strong></div>
      {st && <div><span>الأيام المتبقية</span><strong><Count value={st.remainingDays}/></strong></div>}
      {st && <div><span>موظفو الشركة</span><strong><Count value={st.staffCount}/></strong></div>}
      {st && <div><span>استخدام المشتركين</span><strong><Percent value={st.subscribersPercent}/></strong></div>}
      {st && <div><span>استخدام الأبراج</span><strong><Percent value={st.towersPercent}/></strong></div>}
      {s.note && <div><span>ملاحظة</span><strong>{s.note}</strong></div>}
    </div>}
    {c.statsError && !c.error && <p className="kooma-live-muted">تعذرت قراءة إحصاءات الاستخدام: {c.statsError.title}</p>}
    {d && <div className="kooma-live-form">
      <label>الباقة<select value={d.planId} onChange={e => set({planId: e.target.value})}>{!plans.some(p => p.id === d.planId) && <option value={d.planId}>{d.planId}</option>}{plans.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select>{c.fields.plan_id?.map(m => <small key={m} className="error" role="alert">{m}</small>)}</label>
      <label>تاريخ الانتهاء<input type="date" dir="ltr" value={d.endsAt} onChange={e => set({endsAt: e.target.value})}/>{c.fields.ends_at?.map(m => <small key={m} className="error" role="alert">{m}</small>)}</label>
      <label>الحالة<select value={d.status} onChange={e => set({status: e.target.value})}>{!SUBSCRIPTION_STATUSES.includes(d.status as never) && d.status && <option value={d.status}>{d.status}</option>}{SUBSCRIPTION_STATUSES.map(x => <option key={x} value={x}>{subscriptionStatusLabel[x]}</option>)}</select>{c.fields.status?.map(m => <small key={m} className="error" role="alert">{m}</small>)}</label>
      <label>ملاحظة (اختياري)<textarea rows={2} value={d.note} onChange={e => set({note: e.target.value})}/></label>
      {c.formError && <p role="alert" className="kooma-live-error">{c.formError}</p>}
      {c.confirming && <p className="demo-warning"><AlertTriangle size={16} aria-hidden="true"/> سيتغير اشتراك الشركة على الخادم فوراً (PATCH). لا يُسجّل هذا دفعة مالية.</p>}
      <div className="kooma-live-actions"><button type="button" className="btn light" disabled={c.busy} onClick={c.cancel}>إلغاء</button>
        {c.confirming ? <button type="button" className="btn blue" disabled={c.busy} onClick={() => void c.save()}>{c.busy ? 'جارٍ الحفظ...' : 'تأكيد التعديل'}</button>
          : <button type="button" className="btn blue" disabled={c.busy} onClick={c.review}>مراجعة التعديل</button>}</div>
    </div>}
  </section>;
}
