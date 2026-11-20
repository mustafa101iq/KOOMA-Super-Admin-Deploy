import {Activity, AlertCircle, CheckCircle2, ChevronLeft, Headphones, MessageSquare, RefreshCcw, Send, X} from 'lucide-react';
import {useSupportTicketsController} from '../controllers/useSupportTicketsController';
import {ticketDisplayStatus, ticketPriorityLabel, type TicketStatus} from '../models/ticket.normalize';
import {PageMasthead, SearchBox, StatePill, Empty} from '../../../shared/ui/platformSections';
import {StatTile} from '../../../shared/ui/SectionHero';
import {ServiceState} from '../../../shared/ui/ServiceState';
import {DateText, Ltr, formatCount} from '../../../shared/format/index';

const statusKind = (s: TicketStatus) => s === 'unknown' ? 'draft' : s;

/** Central support desk for tenant companies — live from /support/tickets. */
export function SupportPage({token}: {token: string; onInfo?: (m: string) => void}) {
  const c = useSupportTicketsController({token});
  const t = c.selected;
  const lanes = [
    {id: 'all', label: 'جميع التذاكر', count: c.counts.all, icon: Headphones, tone: 'blue'},
    {id: 'open', label: 'تحتاج متابعة', count: c.counts.open, icon: AlertCircle, tone: 'rose'},
    {id: 'progress', label: 'قيد المعالجة', count: c.counts.progress, icon: Activity, tone: 'amber'},
    {id: 'closed', label: 'مغلقة', count: c.counts.closed, icon: CheckCircle2, tone: 'mint'},
  ] as const;
  return <>
    <PageMasthead dataSource="api" theme="support" icon={Headphones} eyebrow="SERVICE DESK / 04" title="مركز دعم الشركات"
      description="تذاكر الشركات المشتركة في منصة KOOMA مباشرة من الخادم: متابعة الحالة والرد على الشركة."
      metric={c.error ? 'غير متاح' : formatCount(c.counts.open)} metricLabel={c.error ? 'تعذر تحميل الخدمة' : 'تذاكر مفتوحة'}/>
    {c.error ? <ServiceState error={c.error} onRetry={() => void c.load()} busy={c.loading}/> :
      <div className="sx-tiles">{lanes.map(l => <StatTile key={l.id} icon={l.icon} tone={l.tone} label={l.label} value={l.count}
        hint={l.id === 'all' ? (c.truncated ? 'أول 1,000 تذكرة محمّلة' : 'حسب الخادم') : 'اضغطي للتصفية'}
        share={c.counts.all ? Math.round(l.count / c.counts.all * 100) : 0}
        active={c.filter === l.id} onClick={() => c.setFilter(l.id === c.filter ? 'all' : l.id)}/>)}</div>}
    <section className="panel admin-section-panel" aria-busy={c.loading}>
      <div className="admin-panel-bar">
        <div><h2>قائمة التذاكر</h2><p>اضغطي على أي تذكرة لعرض المحادثة وتحديث حالتها.</p></div>
        <div className="admin-toolbar">
          <SearchBox value={c.query} onChange={c.setQuery} placeholder="رقم التذكرة أو الشركة"/>
          <select aria-label="فلتر حالة الدعم" value={c.filter} onChange={e => c.setFilter(e.target.value as typeof c.filter)}>
            <option value="all">كل الحالات</option><option value="open">مفتوحة</option><option value="progress">قيد المتابعة</option><option value="closed">مغلقة</option>
          </select>
          <button type="button" className="btn light small" disabled={c.loading} onClick={() => void c.load()}><RefreshCcw size={15} aria-hidden="true"/> تحديث</button>
        </div>
      </div>
      {c.loading && <p role="status" className="kooma-live-muted">جارٍ جلب التذاكر من الخادم...</p>}
      {!c.loading && !c.error && <>
        <div className="admin-ticket-grid">{c.filtered.map(x => <button type="button" key={x.id} className="admin-ticket" onClick={() => c.open(x)}>
          <div className="admin-ticket-main"><span className="admin-ticket-icon"><MessageSquare size={18}/></span><div><strong>{x.subject}</strong><small>{x.tenantName}</small>{x.number && <small><Ltr>{x.number}</Ltr></small>}</div></div>
          <div className="admin-ticket-meta"><StatePill kind={statusKind(x.status)} label={ticketDisplayStatus(x)}/>{x.priority !== 'unknown' && <StatePill kind={x.priority} label={`أولوية ${ticketPriorityLabel[x.priority]}`}/>}<DateText value={x.updatedAt}/><ChevronLeft size={17}/></div>
        </button>)}</div>
        {c.filtered.length === 0 && <Empty title={c.items.length ? 'ماكو تذاكر تطابق البحث' : 'لا توجد تذاكر دعم على الخادم'}/>}
      </>}
    </section>

    {t && <div className="modal-backdrop" dir="rtl" onMouseDown={e => { if (e.target === e.currentTarget) c.close(); }}>
      <section className="modal compact-modal admin-ticket-dialog" role="dialog" aria-modal="true" aria-labelledby="ticket-title">
        <div className="modal-header"><div><h2 id="ticket-title">{t.subject}</h2><p>{t.tenantName}{t.number && <> · <Ltr>{t.number}</Ltr></>} · <DateText value={t.createdAt}/></p></div><button type="button" className="icon-btn" aria-label="إغلاق" disabled={!!c.busy} onClick={c.close}><X size={18}/></button></div>
        <div className="modal-body">
          <div className="admin-ticket-details"><StatePill kind={statusKind(t.status)} label={ticketDisplayStatus(t)}/>{t.priority !== 'unknown' && <StatePill kind={t.priority} label={`أولوية ${ticketPriorityLabel[t.priority]}`}/>}{t.category && <span className="muted-pill">{t.category}</span>}{t.assignee && <span className="muted-pill">المسؤول: {t.assignee}</span>}</div>
          {c.detailLoading && <p role="status" className="kooma-live-muted">جارٍ تحميل المحادثة...</p>}
          {c.detailError && <ServiceState error={c.detailError}/>}
          {t.body && <p className="admin-ticket-description">{t.body}</p>}
          {t.messages.length > 0 && <ol className="kooma-ticket-thread" aria-label="المحادثة">{t.messages.map(m => <li key={m.id} className={m.fromPlatform ? 'is-platform' : 'is-tenant'}>
            <div><strong>{m.fromPlatform ? `فريق KOOMA · ${m.author}` : m.author}</strong><DateText value={m.createdAt} withTime/></div><p>{m.body}</p></li>)}</ol>}
          {!c.detailLoading && !t.messages.length && !c.detailError && <p className="kooma-live-muted">لا توجد ردود بعد.</p>}
          <label className="admin-form-field">الرد على الشركة<textarea rows={4} maxLength={4000} value={c.reply} disabled={!!c.busy} onChange={e => c.setReply(e.target.value)} placeholder="اكتبي ردك هنا..."/>{c.fields.body?.map(m => <small key={m} className="error" role="alert">{m}</small>)}</label>
          <div className="kooma-ticket-actions">
            <label className="admin-form-field">حالة التذكرة<select value={c.status} disabled={!!c.busy} onChange={e => c.setStatus(e.target.value as typeof c.status)}>
              {c.status === '' && <option value="">— غير معروفة —</option>}<option value="open">مفتوحة</option><option value="progress">قيد المتابعة</option><option value="closed">مغلقة</option></select>{c.fields.status?.map(m => <small key={m} className="error" role="alert">{m}</small>)}</label>
            <button type="button" className="btn light" disabled={!!c.busy || !c.status || c.status === t.status} onClick={() => void c.saveStatus()}>{c.busy === 'status' ? 'جارٍ الحفظ...' : 'حفظ الحالة'}</button>
          </div>
          {c.formError && <p role="alert" className="kooma-live-error">{c.formError}</p>}
          {c.notice && <p role="status" className="kooma-live-success">{c.notice}</p>}
        </div>
        <div className="modal-footer"><button type="button" className="btn light" disabled={!!c.busy} onClick={c.close}>إغلاق</button><button type="button" className="btn blue" disabled={!!c.busy || c.reply.trim().length < 2} onClick={() => void c.sendReply()}><Send size={16} aria-hidden="true"/>{c.busy === 'reply' ? 'جارٍ الإرسال...' : 'إرسال الرد'}</button></div>
      </section>
    </div>}
  </>;
}
