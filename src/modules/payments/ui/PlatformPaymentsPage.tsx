import {useMemo,useState} from 'react';
import {ArrowDownToLine, BadgeCheck, CalendarClock, Check, CreditCard, Wallet, X} from 'lucide-react';
import {Notice, DemoPayStatus, PaymentRow, paymentsSeed, useDemoState, iqd, paymentLabel, DemoCallout, Stat, SearchBox, StatePill, Empty, downloadCsv, PageMasthead} from '../../../shared/ui/platformSections';
import {planLabel} from '../../../mocks/data';
export function PlatformPaymentsPage({ onInfo, compact = false, embedded = false }: { onInfo: Notice; compact?: boolean; /** Parent already shows the page header. */ embedded?: boolean }) {
  const [items, setItems] = useDemoState<PaymentRow[]>('kooma-ui-v5-payments', paymentsSeed);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | DemoPayStatus>('all');
  const [marking, setMarking] = useState<string | null>(null);
  const list = useMemo(() => items.filter(p =>
    (filter === 'all' || filter === p.status) &&
    `${p.company} ${p.id} ${p.method}`.toLowerCase().includes(query.trim().toLowerCase()),
  ), [items, query, filter]);
  const paid = items.filter(p=>p.status==='paid').reduce((sum,p)=>sum+p.amount,0);
  const pending = items.filter(p=>p.status!=='paid').reduce((sum,p)=>sum+p.amount,0);
  const exportRows = () => downloadCsv('kooma-demo-platform-payments.csv', ['Reference', 'Company', 'Plan', 'Amount IQD', 'Date', 'Method', 'Status'], list.map(p=>[p.id,p.company,p.plan,p.amount,p.date,p.method,paymentLabel[p.status]]));
  return <>
    {!compact && !embedded && <PageMasthead theme="payments" icon={Wallet} eyebrow="FINANCE / 03" title="المدفوعات والتحصيل" description="دفتر تراخيص المنصة: مدفوعات الشركات، الحالات المعلقة، وإجراءات المتابعة — بعيداً عن جباية المشتركين." metric={iqd(paid)} metricLabel="مدفوعات العينة المسددة" action={<button className="btn blue" onClick={exportRows}><ArrowDownToLine size={16}/> تصدير CSV</button>}/>}
    {!compact && <div className="admin-stats-grid"><Stat icon={CreditCard} label="الفواتير في العينة" number={String(items.length)} note="فواتير تجريبية"/><Stat icon={Wallet} label="مبالغ مسددة" number={iqd(paid)} note="على مستوى KOOMA فقط"/><Stat icon={CalendarClock} label="مبالغ معلّقة ومتأخرة" number={iqd(pending)} note="بحسب الحالات التجريبية"/><Stat icon={BadgeCheck} label="الفواتير المسددة" number={String(items.filter(x=>x.status==='paid').length)} note="من مجموع الفواتير"/></div>}
    <DemoCallout>هذا سجل مدفوعات تراخيص المنصة، وليس جباية اشتراكات الإنترنت من المشتركين. تأكيد الدفع هنا يغيّر بيانات العرض بالمتصفح فقط ولا ينفّذ عملية مالية.</DemoCallout>
    <section className="panel admin-section-panel">
      <div className="admin-panel-bar"><div><h2>{compact?'سجل مدفوعات أصحاب الأبراج':'سجل فواتير المنصة'}</h2><p>الفواتير المرجعية وحالات التحصيل</p></div><div className="admin-toolbar"><SearchBox value={query} onChange={setQuery} placeholder="شركة أو رقم فاتورة"/><select value={filter} onChange={e=>setFilter(e.target.value as typeof filter)} aria-label="فلتر حالة الفاتورة"><option value="all">كل الحالات</option><option value="paid">مسددة</option><option value="pending">بانتظار التأكيد</option><option value="overdue">متأخرة</option></select><button className="btn light small" onClick={exportRows}><ArrowDownToLine size={15}/> CSV</button></div></div>
      <div className="admin-table-scroller"><table className="admin-table"><thead><tr><th>الفاتورة</th><th>الشركة</th><th>باقة المنصة</th><th>المبلغ</th><th>الطريقة</th><th>التاريخ</th><th>الحالة</th><th>الإجراء</th></tr></thead><tbody>
        {list.map(p=><tr key={p.id}><td dir="ltr">{p.id}</td><td><strong>{p.company}</strong></td><td>{planLabel(p.plan)}</td><td dir="ltr" className="admin-number">{iqd(p.amount)}</td><td>{p.method}</td><td dir="ltr">{p.date}</td><td><StatePill kind={p.status} label={paymentLabel[p.status]}/></td><td>{p.status==='paid'?<span className="admin-table-muted">مكتملة</span>:<button className="btn light small" onClick={()=>setMarking(p.id)}>تأكيد تجريبي</button>}</td></tr>)}
      </tbody></table></div>
      <div className="admin-mobile-stack">{list.map(p=><article className="admin-record" key={p.id}><div className="admin-record-head"><div><strong>{p.company}</strong><small dir="ltr">{p.id}</small></div><StatePill kind={p.status} label={paymentLabel[p.status]}/></div><div className="admin-fact-grid"><div><span>المبلغ</span><strong dir="ltr">{iqd(p.amount)}</strong></div><div><span>الباقة</span><strong>{planLabel(p.plan)}</strong></div><div><span>طريقة الدفع</span><strong>{p.method}</strong></div><div><span>التاريخ</span><strong dir="ltr">{p.date}</strong></div></div>{p.status!=='paid'&&<button className="btn light full" onClick={()=>setMarking(p.id)}>تأكيد السداد (تجريبي)</button>}</article>)}</div>
      {list.length===0&&<Empty/>}
    </section>
    {marking && <div className="modal-backdrop" onMouseDown={e=>{if(e.currentTarget===e.target)setMarking(null);}}><section className="modal compact-modal admin-confirm" role="dialog" aria-modal="true" aria-labelledby="pay-confirm"><div className="modal-header"><div><h2 id="pay-confirm">تأكيد دفع تجريبي</h2><p>هذه العملية لا تُرسل للسيرفر</p></div><button className="icon-btn" onClick={()=>setMarking(null)} aria-label="إغلاق"><X size={18}/></button></div><div className="modal-body"><p>هل تريدين تحويل حالة الفاتورة <strong dir="ltr">{marking}</strong> إلى مسددة داخل نموذج العرض فقط؟</p><DemoCallout>في النظام الحقيقي يجب مراجعة المستند، والصلاحيات، ومنع التكرار، وتسجيل العملية في Audit Log.</DemoCallout></div><div className="modal-footer"><button className="btn light" onClick={()=>setMarking(null)}>إلغاء</button><button className="btn blue" onClick={()=>{setItems(old=>old.map(p=>p.id===marking?{...p,status:'paid'}:p));setMarking(null);onInfo('تم تحديث الفاتورة في بيانات المتصفح التجريبية فقط، بدون تسجيل دفع فعلي.');}}><Check size={16}/> تأكيد تجريبي</button></div></section></div>}
  </>;
}
