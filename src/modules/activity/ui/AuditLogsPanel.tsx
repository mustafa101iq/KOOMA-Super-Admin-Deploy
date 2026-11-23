import {ChevronLeft, ChevronRight, LockKeyhole, RefreshCcw, Search} from 'lucide-react';
import {useAuditLogsController} from '../controllers/useAuditLogsController';
import {PageMasthead, Empty, StatePill} from '../../../shared/ui/platformSections';
import {ServiceState} from '../../../shared/ui/ServiceState';
import {DateText, Ltr, formatCount} from '../../../shared/format/index';

const resultLabel = {success: 'نجاح', failure: 'فشل', unknown: '—'} as const;
const resultKind = {success: 'success', failure: 'rejected', unknown: 'draft'} as const;

/** Super Admin audit trail — live from GET /audit-logs (replaces the former demo security log). */
export function AuditLogsPanel({token, canView, action}: {token: string; canView: boolean; action?: React.ReactNode}) {
  const c = useAuditLogsController({token, canView});
  return <>
    <PageMasthead dataSource="api" theme="audit" icon={LockKeyhole} eyebrow="SECURITY / 06" title="سجل تدقيق المنصة"
      description="إجراءات موظفي KOOMA على المنصة مباشرة من الخادم (GET /audit-logs) — للقراءة فقط."
      metric={c.error ? 'غير متاح' : formatCount(c.rows.length)} metricLabel={c.error ? 'تعذر تحميل الخدمة' : (c.truncated ? 'أحدث 200 عملية' : 'عمليات محمّلة')} action={action}/>
    {!canView ? <div className="kf-service-state is-error" role="status"><strong>لا تملك صلاحية</strong><span>يتطلب سجل التدقيق صلاحية viewPlatformAudit.</span></div> : <>
      {c.error && <ServiceState error={c.error} onRetry={() => void c.load()} busy={c.loading}/>}
      <section className="panel admin-section-panel" aria-busy={c.loading}>
        <div className="admin-panel-bar">
          <div><h2>آخر العمليات</h2><p>البحث والتاريخ يُطبّقان على الخادم.</p></div>
          <button type="button" disabled={c.loading} className="btn light" onClick={() => void c.load()}><RefreshCcw size={16} aria-hidden="true"/> تحديث</button>
        </div>
        <form className="admin-toolbar" onSubmit={e => { e.preventDefault(); void c.load(); }}>
          <label className="admin-input-wrap"><Search size={16} aria-hidden="true"/><input value={c.q} onChange={e => c.setQ(e.target.value)} placeholder="بحث في العمليات" aria-label="بحث في العمليات"/></label>
          <label className="admin-form-field">من<input type="date" dir="ltr" value={c.from} onChange={e => c.setFrom(e.target.value)}/></label>
          <label className="admin-form-field">إلى<input type="date" dir="ltr" value={c.to} min={c.from || undefined} onChange={e => c.setTo(e.target.value)}/></label>
          <button type="submit" className="btn blue small" disabled={c.loading}>تطبيق</button>
        </form>
        {c.loading && <p role="status" className="kooma-live-muted">جارٍ التحميل...</p>}
        {!c.loading && !c.error && !c.rows.length && <Empty title="لا توجد عمليات مطابقة"/>}
        {c.visible.length > 0 && <ul className="sx-activity">{c.visible.map(x => <li key={x.id} className="sx-activity-item">
          <span className="sx-activity-dot" aria-hidden="true"/>
          <div className="sx-activity-body">
            <div className="sx-activity-head"><strong>{x.action}</strong><DateText value={x.at} withTime/></div>
            {x.detail && <p>{x.detail}</p>}
            <small>{x.actor}{x.target && <> · {x.target}</>}{x.actionCode && x.actionCode !== x.action && <> · <Ltr>{x.actionCode}</Ltr></>}{x.ip && <> · <Ltr>{x.ip}</Ltr></>} {x.result !== 'unknown' && <StatePill kind={resultKind[x.result]} label={resultLabel[x.result]}/>}</small>
          </div>
        </li>)}</ul>}
        {c.pages > 1 && <div className="sx-pager"><button type="button" className="btn light small" disabled={c.page <= 1} onClick={() => c.setPage(c.page - 1)}><ChevronRight size={15} aria-hidden="true"/> السابق</button><span>صفحة {formatCount(c.page)} من {formatCount(c.pages)}</span><button type="button" className="btn light small" disabled={c.page >= c.pages} onClick={() => c.setPage(c.page + 1)}>التالي <ChevronLeft size={15} aria-hidden="true"/></button></div>}
      </section>
    </>}
  </>;
}
