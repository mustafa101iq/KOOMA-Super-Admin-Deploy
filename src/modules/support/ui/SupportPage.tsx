import {Activity, AlertCircle, CheckCircle2, ChevronLeft, Clock3, Headphones, MessageSquare, Plus, RefreshCcw, Send, Wifi, WifiOff, X} from 'lucide-react';
import {useSupportTicketsController, type RealtimeState} from '../controllers/useSupportTicketsController';
import {TICKET_STATES, type TicketPriorityLevel, ticketPriorityLevelLabel, ticketStateLabel, ticketDisplayStatus, type SupportTicket, type TicketState} from '../models/ticket.normalize';
import {PageMasthead, SearchBox, StatePill, Empty} from '../../../shared/ui/platformSections';
import {StatTile} from '../../../shared/ui/SectionHero';
import {ServiceState} from '../../../shared/ui/ServiceState';
import {DateText, Ltr, Phone, PhoneLinks, formatCount} from '../../../shared/format/index';
import type {TicketContact} from '../models/ticket.contact';
import {hasPermission} from '../../../core/auth/permissions';
import type {PlatformUser} from '../../../core/api/api.types';

const stateKind: Record<TicketState, string> = {open: 'open', in_progress: 'progress', waiting_tenant: 'pending', resolved: 'closed', closed: 'closed'};
const priorityKind = {low: 'low', normal: 'medium', high: 'high', urgent: 'high'} as const;
const pillFor = (t: SupportTicket) => <StatePill kind={t.state ? stateKind[t.state] : 'draft'} label={t.state ? ticketStateLabel[t.state] : ticketDisplayStatus(t)}/>;
const priorityPill = (t: SupportTicket) => t.priorityLevel ? <StatePill kind={priorityKind[t.priorityLevel]} label={`أولوية ${ticketPriorityLevelLabel[t.priorityLevel]}`}/> : null;

const hubLabel: Record<RealtimeState, {text: string; tone: string}> = {
  idle: {text: 'غير متصل', tone: 'is-off'}, connecting: {text: 'يتصل...', tone: 'is-wait'}, connected: {text: 'متصل', tone: 'is-on'},
  reconnecting: {text: 'يعيد الاتصال', tone: 'is-wait'}, disconnected: {text: 'غير متصل', tone: 'is-off'},
};
function HubIndicator({state}: {state: RealtimeState}) {
  const l = hubLabel[state];
  return <span className={`kooma-hub-state ${l.tone}`} role="status" title={state === 'disconnected' ? 'التحديث اللحظي غير متاح؛ الصفحة تعمل عبر REST' : undefined}>
    {state === 'connected' ? <Wifi size={13} aria-hidden="true"/> : <WifiOff size={13} aria-hidden="true"/>} {l.text}
  </span>;
}

/** Company contact for the open ticket (GET /tenants/{id}): phones as tel: + WhatsApp links, owner, assignee. */
function TicketContactCard({ticket, contact, state, onRetry, assigneePhone}: {ticket: SupportTicket; contact: TicketContact | null; state: 'idle' | 'loading' | 'error'; onRetry: () => void; assigneePhone: string}) {
  if (!ticket.tenantId) return null;
  const phoneRow = (label: string, value: string, who: string) => <div><span>{label}</span><strong>{value ? <><Phone value={value} link/><PhoneLinks value={value} label={who}/></> : <span className="muted">غير مسجّل</span>}</strong></div>;
  return <section className="kooma-ticket-contact" aria-label="بيانات التواصل مع الشركة">
    {state === 'loading' && <p role="status" className="kooma-live-muted">جارٍ تحميل بيانات التواصل...</p>}
    {state === 'error' && <p className="kooma-live-muted">تعذّر تحميل بيانات التواصل. <button type="button" className="btn light small" onClick={onRetry}>إعادة المحاولة</button></p>}
    {contact && <>
      {phoneRow('هاتف الشركة', contact.companyPhone, contact.companyName || ticket.tenantName)}
      <div><span>المالك</span><strong>{contact.ownerName || <span className="muted">غير مسجّل</span>}{contact.ownerUsername && <span className="muted"> · <Ltr>{contact.ownerUsername}</Ltr></span>}</strong></div>
      {phoneRow('هاتف المالك', contact.ownerPhone, contact.ownerName || 'المالك')}
    </>}
    {ticket.assignee && <div><span>المسؤول من فريق KOOMA</span><strong>{ticket.assignee}{assigneePhone && <> · <Phone value={assigneePhone} link/></>}</strong></div>}
  </section>;
}

/** Central support desk for tenant companies — REST /support/tickets + realtime hub for the open ticket. */
export function SupportPage({token, user, companies = []}: {token: string; user?: PlatformUser; companies?: {id: string; name: string}[]; onInfo?: (m: string) => void}) {
  const canManage = !!user && hasPermission(user, 'managePlatformSupport');
  const c = useSupportTicketsController({token, canManage});
  const t = c.selected;
  const lanes = [
    {id: 'all', label: 'جميع التذاكر', icon: Headphones, tone: 'blue'},
    {id: 'open', label: ticketStateLabel.open, icon: AlertCircle, tone: 'rose'},
    {id: 'in_progress', label: ticketStateLabel.in_progress, icon: Activity, tone: 'amber'},
    {id: 'waiting_tenant', label: ticketStateLabel.waiting_tenant, icon: Clock3, tone: 'blue'},
    {id: 'resolved', label: ticketStateLabel.resolved, icon: CheckCircle2, tone: 'mint'},
    {id: 'closed', label: ticketStateLabel.closed, icon: CheckCircle2, tone: 'mint'},
  ] as const;
  return <>
    <PageMasthead dataSource="api" theme="support" icon={Headphones} eyebrow="SERVICE DESK / 04" title="مركز دعم الشركات"
      description="تذاكر الشركات المشتركة في منصة KOOMA مباشرة من الخادم، مع تحديث لحظي للمحادثة المفتوحة."
      metric={c.error ? 'غير متاح' : formatCount(c.counts.open)} metricLabel={c.error ? 'تعذر تحميل الخدمة' : 'تذاكر مفتوحة'}/>
    {c.error ? <ServiceState error={c.error} onRetry={() => void c.load()} busy={c.loading}/> :
      <div className="sx-tiles kooma-support-lanes">{lanes.map(l => <StatTile key={l.id} icon={l.icon} tone={l.tone} label={l.label} value={c.counts[l.id]}
        hint={l.id === 'all' ? (c.truncated ? 'أول 1,000 تذكرة محمّلة' : 'حسب الخادم') : 'اضغط للتصفية'}
        share={c.counts.all ? Math.round(c.counts[l.id] / c.counts.all * 100) : 0}
        active={c.filter === l.id} onClick={() => c.setFilter(l.id === c.filter ? 'all' : l.id)}/>)}</div>}
    <section className="panel admin-section-panel" aria-busy={c.loading}>
      <div className="admin-panel-bar">
        <div><h2>قائمة التذاكر</h2><p>{c.canManage ? 'اضغط على أي تذكرة لعرض المحادثة والرد وتحديث حالتها.' : 'عرض فقط: الرد وتغيير الحالة يتطلبان صلاحية managePlatformSupport.'}</p></div>
        <div className="admin-toolbar">
          <SearchBox value={c.query} onChange={c.setQuery} placeholder="رقم التذكرة أو الشركة"/>
          <select aria-label="فلتر حالة الدعم" value={c.filter} onChange={e => c.setFilter(e.target.value as typeof c.filter)}>
            <option value="all">كل الحالات</option>{TICKET_STATES.map(s => <option key={s} value={s}>{ticketStateLabel[s]}</option>)}
          </select>
          <button type="button" className="btn light small" disabled={c.loading} onClick={() => void c.load()}><RefreshCcw size={15} aria-hidden="true"/> تحديث</button>
          {c.canManage && <button type="button" className="btn blue small" onClick={c.openCreate}><Plus size={15} aria-hidden="true"/> تذكرة جديدة</button>}
        </div>
      </div>
      {c.notice && !t && <p role="status" className="kooma-live-success">{c.notice}</p>}
      {c.loading && <p role="status" className="kooma-live-muted">جارٍ جلب التذاكر من الخادم...</p>}
      {!c.loading && !c.error && <>
        <div className="admin-ticket-grid">{c.filtered.map(x => <button type="button" key={x.id} className="admin-ticket" onClick={() => c.open(x)}>
          <div className="admin-ticket-main"><span className="admin-ticket-icon"><MessageSquare size={18}/></span><div><strong>{x.subject}</strong><small>{x.tenantName}</small>{x.number && <small><Ltr>{x.number}</Ltr></small>}</div></div>
          <div className="admin-ticket-meta">{pillFor(x)}{priorityPill(x)}<DateText value={x.updatedAt}/><ChevronLeft size={17}/></div>
        </button>)}</div>
        {c.filtered.length === 0 && <Empty title={c.items.length ? 'ماكو تذاكر تطابق البحث' : 'لا توجد تذاكر دعم على الخادم'}/>}
      </>}
    </section>

    {c.createDraft && <div className="modal-backdrop" dir="rtl" onMouseDown={e => { if (e.target === e.currentTarget) c.closeCreate(); }}>
      <section className="modal compact-modal" role="dialog" aria-modal="true" aria-labelledby="new-ticket-title">
        <div className="modal-header"><div><h2 id="new-ticket-title">تذكرة دعم جديدة</h2><p>تُفتح باسم فريق KOOMA وتظهر للشركة المحددة.</p></div><button type="button" className="icon-btn" aria-label="إغلاق" disabled={!!c.busy} onClick={c.closeCreate}><X size={18}/></button></div>
        <div className="modal-body"><fieldset className="kooma-payment-form" disabled={!!c.busy}>
          <label className="admin-form-field">الشركة<select value={c.createDraft.tenantId} onChange={e => { c.setCreateDraft({...c.createDraft!, tenantId: e.target.value}); c.setCreateConfirm(false); }}><option value="">— اختر الشركة —</option>{companies.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select>{c.fields.tenant_id?.map(m => <small key={m} className="error" role="alert">{m}</small>)}</label>
          <label className="admin-form-field">العنوان<input maxLength={200} value={c.createDraft.subject} onChange={e => { c.setCreateDraft({...c.createDraft!, subject: e.target.value}); c.setCreateConfirm(false); }}/>{c.fields.subject?.map(m => <small key={m} className="error" role="alert">{m}</small>)}</label>
          <label className="admin-form-field">الأولوية<select value={c.createDraft.priority} onChange={e => c.setCreateDraft({...c.createDraft!, priority: e.target.value as TicketPriorityLevel})}>{(['low', 'normal', 'high', 'urgent'] as const).map(p => <option key={p} value={p}>{ticketPriorityLevelLabel[p]}</option>)}</select></label>
          <label className="admin-form-field">نص التذكرة<textarea rows={4} maxLength={4000} value={c.createDraft.body} onChange={e => { c.setCreateDraft({...c.createDraft!, body: e.target.value}); c.setCreateConfirm(false); }}/>{c.fields.body?.map(m => <small key={m} className="error" role="alert">{m}</small>)}</label>
          <label className="kooma-payment-confirm"><input type="checkbox" checked={c.createConfirm} onChange={e => c.setCreateConfirm(e.target.checked)}/> أؤكد فتح تذكرة حقيقية تظهر للشركة</label>
        </fieldset>{c.formError && <p role="alert" className="kooma-live-error">{c.formError}</p>}</div>
        <div className="modal-footer"><button type="button" className="btn light" disabled={!!c.busy} onClick={c.closeCreate}>إلغاء</button><button type="button" className="btn blue" disabled={!!c.busy || !c.createConfirm} onClick={() => void c.submitCreate()}><Send size={16} aria-hidden="true"/>{c.busy ? 'جارٍ الإنشاء...' : 'فتح التذكرة'}</button></div>
      </section>
    </div>}
    {t && <div className="modal-backdrop" dir="rtl" onMouseDown={e => { if (e.target === e.currentTarget) c.close(); }}>
      <section className="modal compact-modal admin-ticket-dialog" role="dialog" aria-modal="true" aria-labelledby="ticket-title">
        <div className="modal-header"><div><h2 id="ticket-title">{t.subject}</h2><p>{t.tenantName}{t.number && <> · <Ltr>{t.number}</Ltr></>} · <DateText value={t.createdAt}/></p></div><HubIndicator state={c.hubState}/><button type="button" className="icon-btn" aria-label="إغلاق" disabled={!!c.busy} onClick={c.close}><X size={18}/></button></div>
        <div className="modal-body">
          <div className="admin-ticket-details">{pillFor(t)}{priorityPill(t)}{t.category && <span className="muted-pill">{t.category}</span>}{t.assignee && <span className="muted-pill">المسؤول: {t.assignee}</span>}</div>
          <TicketContactCard ticket={t} contact={c.contact} state={c.contactState} onRetry={c.retryContact} assigneePhone={c.assigneePhone}/>
          {c.detailLoading && <p role="status" className="kooma-live-muted">جارٍ تحميل المحادثة...</p>}
          {c.detailError && <ServiceState error={c.detailError}/>}
          {t.body && <p className="admin-ticket-description">{t.body}</p>}
          {t.messages.length > 0 && <ol className="kooma-ticket-thread" aria-label="المحادثة" aria-live="polite">{t.messages.map(m => <li key={m.id} className={m.fromPlatform ? 'is-platform' : 'is-tenant'}>
            <div><strong>{m.fromPlatform ? `فريق KOOMA · ${m.author}` : m.author}</strong><DateText value={m.createdAt} withTime/></div><p>{m.body}</p></li>)}</ol>}
          {!c.detailLoading && !t.messages.length && !c.detailError && <p className="kooma-live-muted">لا توجد ردود بعد.</p>}
          {c.canManage && (c.canReply
            ? <label className="admin-form-field">الرد على الشركة<textarea rows={4} maxLength={4000} value={c.reply} disabled={!!c.busy} onChange={e => c.setReply(e.target.value)} placeholder="اكتب ردك هنا..."/>{c.fields.body?.map(m => <small key={m} className="error" role="alert">{m}</small>)}</label>
            : <p className="kooma-live-muted">التذكرة {t.state ? ticketStateLabel[t.state] : ''}؛ لا يمكن الرد عليها. غيّر حالتها لإعادة فتحها.</p>)}
          {c.canManage && <div className="kooma-ticket-actions">
            <label className="admin-form-field">حالة التذكرة<select value={c.status} disabled={!!c.busy} onChange={e => c.setStatus(e.target.value as typeof c.status)}>
              {c.status === '' && <option value="">— غير معروفة —</option>}{TICKET_STATES.map(s => <option key={s} value={s}>{ticketStateLabel[s]}</option>)}</select>{c.fields.status?.map(m => <small key={m} className="error" role="alert">{m}</small>)}</label>
            <button type="button" className="btn light" disabled={!!c.busy || !c.status || c.status === t.state} onClick={() => void c.saveStatus()}>{c.busy === 'status' ? 'جارٍ الحفظ...' : 'حفظ الحالة'}</button>
          </div>}
          {c.canManage && <div className="kooma-ticket-actions">
            <label className="admin-form-field">المسؤول<select value={c.assignee} disabled={!!c.busy} onChange={e => c.setAssignee(e.target.value)}>
              <option value="">— غير مسند —</option>{t.assigneeId && !c.agents.some(a => a.id === t.assigneeId) && <option value={t.assigneeId}>{t.assignee || t.assigneeId}</option>}{c.agents.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select>{c.fields.assigned_to_platform_user_id?.map(m => <small key={m} className="error" role="alert">{m}</small>)}</label>
            <label className="admin-form-field">الأولوية<select value={c.priority} disabled={!!c.busy} onChange={e => c.setPriority(e.target.value as typeof c.priority)}>
              {c.priority === '' && <option value="">— غير محددة —</option>}{(['low', 'normal', 'high', 'urgent'] as const).map(p => <option key={p} value={p}>{ticketPriorityLevelLabel[p]}</option>)}</select>{c.fields.priority?.map(m => <small key={m} className="error" role="alert">{m}</small>)}</label>
            <button type="button" className="btn light" disabled={!!c.busy || !c.assignmentChanged} onClick={() => void c.saveAssignment()}>{c.busy === 'status' ? 'جارٍ الحفظ...' : 'حفظ الإسناد'}</button>
          </div>}
          {c.formError && <p role="alert" className="kooma-live-error">{c.formError}</p>}
          {c.notice && <p role="status" className="kooma-live-success">{c.notice}</p>}
        </div>
        <div className="modal-footer"><button type="button" className="btn light" disabled={!!c.busy} onClick={c.close}>إغلاق</button>{c.canReply && <button type="button" className="btn blue" disabled={!!c.busy || c.reply.trim().length < 2} onClick={() => void c.sendReply()}><Send size={16} aria-hidden="true"/>{c.busy === 'reply' ? 'جارٍ الإرسال...' : 'إرسال الرد'}</button>}</div>
      </section>
    </div>}
  </>;
}
