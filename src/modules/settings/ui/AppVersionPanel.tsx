import {AlertTriangle, PencilLine, RefreshCcw, Smartphone} from 'lucide-react';
import {useAppVersionController} from '../controllers/useAppVersionController';
import {ServiceState} from '../../../shared/ui/ServiceState';
import {DateText, Ltr, NumberInput} from '../../../shared/format/index';

/** Agent app version policy — live GET /app-version; edits use PUT /app-version/{platform} after confirmation. */
export function AppVersionPanel({token}: {token: string}) {
  const c = useAppVersionController({token});
  const d = c.draft;
  const set = (patch: Partial<NonNullable<typeof d>>) => { if (d) { c.setDraft({...d, ...patch}); c.setConfirming(false); } };
  return <section className="panel kooma-live-panel" dir="rtl" aria-labelledby="app-version-title">
    <div className="kooma-live-heading"><div><span className="kooma-live-eyebrow">PLATFORM API</span><h2 id="app-version-title"><Smartphone size={20} aria-hidden="true"/> إصدار تطبيق الوكيل</h2><p>أحدث إصدار وأقل إصدار مدعوم ورابط المتجر لكل منصة، كما يقرأها التطبيق من الخادم.</p></div>
      <button type="button" className="btn light" disabled={c.loading || c.busy} onClick={() => void c.load()}><RefreshCcw size={16} aria-hidden="true"/> تحديث</button></div>
    {c.error && <ServiceState error={c.error} onRetry={() => void c.load()} busy={c.loading}/>}
    {c.notice && <p role="status" className="kooma-live-success">{c.notice}</p>}
    {c.loading && <p role="status" className="kooma-live-muted">جارٍ التحميل...</p>}
    {!c.loading && !c.error && !c.items.length && <p className="kooma-live-muted">لا توجد سياسات إصدار مسجلة على الخادم.</p>}
    {c.items.length > 0 && <div className="kooma-live-records">{c.items.map(x => <article className="kooma-live-record" key={x.platform || x.latestVersion}>
      <div><strong><Ltr>{x.platform || '—'}</Ltr></strong><small>الأحدث <Ltr>{x.latestVersion || '—'}</Ltr> · أقل مدعوم <Ltr>{x.minSupportedVersion || '—'}</Ltr>{x.updatedAt && <> · <DateText value={x.updatedAt}/></>}</small>{x.storeUrl && <small><Ltr>{x.storeUrl}</Ltr></small>}</div>
      <div className="kooma-live-actions">{x.platform && <button type="button" className="btn light" disabled={c.busy} onClick={() => c.edit(x)}><PencilLine size={16} aria-hidden="true"/> تعديل</button>}</div>
    </article>)}</div>}
    {d && c.editing && <div className="kooma-live-form">
      <h3>تعديل سياسة <Ltr>{c.editing}</Ltr></h3>
      <label>أحدث إصدار<input dir="ltr" maxLength={32} value={d.latest} onChange={e => set({latest: e.target.value})}/>{c.fields.latest_version?.map(m => <small key={m} className="error" role="alert">{m}</small>)}</label>
      <label>أقل إصدار مدعوم<input dir="ltr" maxLength={32} value={d.min} onChange={e => set({min: e.target.value})}/>{c.fields.min_supported_version?.map(m => <small key={m} className="error" role="alert">{m}</small>)}</label>
      <label>رابط المتجر<input dir="ltr" maxLength={500} value={d.storeUrl} onChange={e => set({storeUrl: e.target.value})}/>{c.fields.store_url?.map(m => <small key={m} className="error" role="alert">{m}</small>)}</label>
      <label>عنوان رسالة التحديث (اختياري)<input maxLength={200} value={d.title} onChange={e => set({title: e.target.value})}/></label>
      <label>نص رسالة التحديث (اختياري)<textarea rows={3} maxLength={2000} value={d.message} onChange={e => set({message: e.target.value})}/></label>
      <label>أيام الإجبار المرن (0–365، اختياري)<NumberInput value={d.softDays} max={365} maxDigits={3} onValueChange={v => set({softDays: v})}/></label>
      <label className="kooma-payment-confirm"><input type="checkbox" checked={d.inApp} onChange={e => set({inApp: e.target.checked})}/> تحديث داخل التطبيق على Android</label>
      <label>سجل التغييرات (سطر لكل بند)<textarea rows={3} value={d.changelog} onChange={e => set({changelog: e.target.value})}/></label>
      {c.formError && <p role="alert" className="kooma-live-error">{c.formError}</p>}
      {c.confirming && <p className="demo-warning"><AlertTriangle size={16} aria-hidden="true"/> سيُطبّق هذا على كل تطبيقات الوكلاء على <Ltr>{c.editing}</Ltr> فوراً (PUT /app-version). اضغط «تأكيد الحفظ» للمتابعة.</p>}
      <div className="kooma-live-actions">
        <button type="button" className="btn light" disabled={c.busy} onClick={c.cancel}>إلغاء</button>
        {c.confirming ? <button type="button" className="btn blue" disabled={c.busy} onClick={() => void c.save()}>{c.busy ? 'جارٍ الحفظ...' : 'تأكيد الحفظ'}</button>
          : <button type="button" className="btn blue" disabled={c.busy} onClick={c.review}>مراجعة الحفظ</button>}
      </div>
    </div>}
  </section>;
}
