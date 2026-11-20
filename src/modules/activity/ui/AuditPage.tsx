import {useState} from 'react';
import {ArrowDownToLine, Bell, CheckCircle2, FileClock, LockKeyhole} from 'lucide-react';
import {Ltr} from '../../../shared/format/index';
import {AuditRow, auditSeed, PageMasthead, DemoCallout, Stat, SearchBox, StatePill, Empty, downloadCsv} from '../../../shared/ui/platformSections';
export function AuditPage() {
  const [query,setQuery]=useState('');
  const [status,setStatus]=useState<'all'|AuditRow['result']>('all');
  const records=auditSeed.filter(x=>(status==='all'||x.result===status)&&`${x.actor} ${x.subject} ${x.action} ${x.id}`.toLowerCase().includes(query.trim().toLowerCase()));
  const label:Record<AuditRow['result'],string>={success:'نجاح',rejected:'مرفوض',warning:'تنبيه'};
  return <>
    <PageMasthead theme="audit" icon={LockKeyhole} eyebrow="SECURITY / 06" title="مراجعة العمليات الأمنية" description="تسلسل أحداث الإدارة، محاولات الوصول والنتائج الحساسة ضمن سجل للقراءة فقط." metric={String(auditSeed.filter(x=>x.result==='rejected').length).padStart(2,'0')} metricLabel="محاولات مرفوضة في العينة" action={<button className="btn light" onClick={()=>downloadCsv('kooma-demo-audit.csv',['ID','Actor','Action','Subject','Result','Time','Source'],records.map(x=>[x.id,x.actor,x.action,x.subject,label[x.result],x.date,x.source]))}><ArrowDownToLine size={16}/> تصدير CSV</button>}/>
    <div className="admin-stats-grid"><Stat icon={FileClock} label="أحداث تجريبية" number={String(auditSeed.length)} note="لشرح شكل السجل"/><Stat icon={CheckCircle2} label="عمليات ناجحة" number={String(auditSeed.filter(x=>x.result==='success').length)} note="داخل بيانات العرض"/><Stat icon={LockKeyhole} label="محاولات مرفوضة" number={String(auditSeed.filter(x=>x.result==='rejected').length)} note="لإيضاح مراقبة الصلاحيات"/><Stat icon={Bell} label="تنبيهات" number={String(auditSeed.filter(x=>x.result==='warning').length)} note="ليست تنبيهات حية"/></div>
    <DemoCallout>السجل هنا للعرض فقط. بالإنتاج يجب إنشاء الأحداث في الـBackend وعدم السماح للواجهة بتعديلها، مع الاحتفاظ بمعرّف الفاعل والوقت والعملية ونتيجتها.</DemoCallout>
    <section className="panel admin-section-panel"><div className="admin-panel-bar"><div><h2>سجل الأحداث</h2><p>بيانات للعرض فقط — غير متصلة بخدمة Audit Log</p></div><div className="admin-toolbar"><SearchBox value={query} onChange={setQuery} placeholder="بحث في السجلات"/><select aria-label="فلتر نتيجة العملية" value={status} onChange={e=>setStatus(e.target.value as typeof status)}><option value="all">جميع النتائج</option><option value="success">ناجحة</option><option value="rejected">مرفوضة</option><option value="warning">تنبيه</option></select></div></div>
      <div className="admin-table-scroller"><table className="admin-table"><thead><tr><th>رقم السجل</th><th>الفاعل</th><th>العملية</th><th>العنصر</th><th>النتيجة</th><th>الوقت</th><th>المصدر</th></tr></thead><tbody>{records.map(x=><tr key={x.id}><td><Ltr>{x.id}</Ltr></td><td>{x.actor}</td><td>{x.action}</td><td>{x.subject}</td><td><StatePill kind={x.result} label={label[x.result]}/></td><td><Ltr>{x.date}</Ltr></td><td>{x.source}</td></tr>)}</tbody></table></div>
      <div className="admin-mobile-stack">{records.map(x=><article className="admin-record" key={x.id}><div className="admin-record-head"><div><strong>{x.action}</strong><small>{x.actor}</small></div><StatePill kind={x.result} label={label[x.result]}/></div><div className="admin-fact-grid"><div><span>العنصر</span><strong>{x.subject}</strong></div><div><span>المصدر</span><strong>{x.source}</strong></div><div><span>الوقت</span><strong><Ltr>{x.date}</Ltr></strong></div><div><span>رقم السجل</span><strong><Ltr>{x.id}</Ltr></strong></div></div></article>)}</div>
      {records.length===0&&<Empty/>}</section>
  </>;
}
