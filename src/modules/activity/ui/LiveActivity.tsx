import {useLiveActivityController} from '../controllers/useLiveActivityController';

import {ArrowRight, ChevronLeft, ChevronRight, LockKeyhole, RefreshCcw, ShieldCheck} from 'lucide-react';

import {PageMasthead,Empty,SearchBox} from '../../../shared/ui/platformSections';
import {AuditLogsPanel} from './AuditLogsPanel';
import {DateText,Ltr,formatCount} from '../../../shared/format/index';
export function LiveActivity({token,canView,canAudit=false}:{token:string;canView:boolean;canAudit?:boolean}){
 const {rows,loading,error,query,setQuery,actor,setActor,setPage,demo,setDemo,load,filtered,pages,current}=useLiveActivityController({token,canView});
 if(demo) return <>
   <div className="sx-backbar"><button type="button" className="btn light" onClick={()=>setDemo(false)}><ArrowRight size={16} aria-hidden="true"/> العودة إلى أنشطة الشركات</button></div>
   <AuditLogsPanel token={token} canView={canAudit}/>
 </>;
 return <>
   <PageMasthead dataSource="api" theme="audit" icon={ShieldCheck} eyebrow="ACTIVITY / 06" title="سجل أنشطة الشركات" description="نشاط الشركات المتاح من الخادم؛ ليس سجلاً أمنياً شاملاً لإجراءات Super Admin." metric={error?'غير متاح':formatCount(rows.length)} metricLabel={error?'تعذر تحميل الخدمة':'آخر الأنشطة المتاحة'}
     action={<button type="button" className="btn light" onClick={()=>setDemo(true)}><LockKeyhole size={16} aria-hidden="true"/> سجل تدقيق المنصة</button>}/>
   {!canView?<div className="kooma-live-disclaimer">تحتاج صلاحية viewPlatformStats لعرض أنشطة الشركات.</div>:
   <section className="panel admin-section-panel">
     <div className="admin-panel-bar">
       <div><h2>آخر الأنشطة</h2><p>يعيد الخادم آخر 200 نشاط فقط؛ البحث والصفحات ضمن هذه النتيجة.</p></div>
       <button type="button" disabled={loading} className="btn light" onClick={()=>void load()}><RefreshCcw size={16} aria-hidden="true"/> تحديث</button>
     </div>
     <div className="admin-toolbar">
       <SearchBox value={query} onChange={v=>{setQuery(v);setPage(1);}} placeholder="بحث في الأنشطة"/>
       <select aria-label="الفاعل" value={actor} onChange={e=>{setActor(e.target.value);setPage(1);}}><option value="all">كل الفاعلين</option>{[...new Set(rows.map(x=>x.actor))].map(x=><option key={x}>{x}</option>)}</select>
     </div>
     {error&&<p role="alert" className="kooma-live-error">{error}</p>}
     {loading&&<p role="status" className="kooma-live-muted">جارٍ التحميل...</p>}
     {!loading&&!error&&!filtered.length&&<Empty/>}
     {filtered.length>0&&<ul className="sx-activity">{filtered.slice((current-1)*20,current*20).map(x=><li key={x.id} className="sx-activity-item">
       <span className="sx-activity-dot" aria-hidden="true"/>
       <div className="sx-activity-body">
         <div className="sx-activity-head"><strong>{x.action}</strong><DateText value={x.date}/></div>
         {x.detail&&<p>{x.detail}</p>}
         <small>{x.actor} · {x.subject}{x.tenant_id&&<span className="sx-activity-id"> · <Ltr>{x.tenant_id}</Ltr></span>}</small>
       </div>
     </li>)}</ul>}
     {pages>1&&<div className="sx-pager"><button type="button" className="btn light small" disabled={current<=1} onClick={()=>setPage(current-1)}><ChevronRight size={15} aria-hidden="true"/> السابق</button><span>صفحة {formatCount(current)} من {formatCount(pages)}</span><button type="button" className="btn light small" disabled={current>=pages} onClick={()=>setPage(current+1)}>التالي <ChevronLeft size={15} aria-hidden="true"/></button></div>}
   </section>}
 </>;
}
