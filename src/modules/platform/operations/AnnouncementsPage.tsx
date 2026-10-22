import {useState} from 'react';
import {Megaphone, Save} from 'lucide-react';
import {Notice, Bulletin, bulletinSeed, useDemoState, PageMasthead, DemoCallout, SearchBox, StatePill, Empty} from './shared';
export function AnnouncementsPage({ onInfo }: { onInfo: Notice }) {
  const [items,setItems]=useDemoState<Bulletin[]>('kooma-ui-v5-bulletins', bulletinSeed);
  const [draft,setDraft]=useState({title:'',body:'',audience:'جميع الشركات'});
  const [query,setQuery]=useState('');
  const [status,setStatus]=useState<'all'|'draft'|'published'>('all');
  const list=items.filter(x=>(status==='all'||x.status===status)&&`${x.title} ${x.audience}`.toLowerCase().includes(query.trim().toLowerCase()));
  const add=(mode:'draft'|'published')=>{
    if(draft.title.trim().length<4||draft.body.trim().length<10){onInfo('أدخلي عنواناً من 4 أحرف على الأقل ونصاً من 10 أحرف على الأقل.');return;}
    const today=new Date();const newItem:Bulletin={id:`ANN-LOCAL-${Date.now()}`,title:draft.title.trim(),body:draft.body.trim(),audience:draft.audience,status:mode,date:today.toISOString().slice(0,10)};
    setItems(old=>[newItem,...old]);setDraft({title:'',body:'',audience:'جميع الشركات'});
    onInfo(mode==='draft'?'حُفظت مسودة تجريبية داخل الصفحة فقط.':'تم تعليم الإعلان كمنشور داخل البيانات التجريبية فقط؛ لم يُرسل أي إشعار.');
  };
  return <>
    <PageMasthead theme="announcements" icon={Megaphone} eyebrow="BROADCAST / 05" title="استوديو التعميمات" description="اكتبي رسالة مركزة، حددي جمهورها، وراجعي سجل الإعلانات والمسودات ضمن مساحة تحرير منظمة." metric={String(items.filter(item=>item.status==='draft').length).padStart(2,'0')} metricLabel="مسودات محفوظة محلياً"/>
    <div className="v8-broadcast-strip"><div><span className="v8-pulse"/> قناة المعاينة التجريبية</div><span>الإرسال الحقيقي غير مفعل</span><strong>{items.filter(item=>item.status==='published').length} منشورة تجريبياً</strong></div>
    <div className="admin-editor-grid"><section className="panel admin-section-panel admin-compose"><div className="admin-panel-bar"><div><h2>إنشاء تعميم جديد</h2><p>حددي عنوان الرسالة والجمهور المستهدف</p></div><Megaphone size={22} color="#1763ed"/></div><label className="admin-form-field">عنوان التعميم<input value={draft.title} onChange={e=>setDraft(v=>({...v,title:e.target.value}))} maxLength={110} placeholder="مثال: تنبيه مهم بشأن التراخيص"/></label><label className="admin-form-field">الجهات المستهدفة<select value={draft.audience} onChange={e=>setDraft(v=>({...v,audience:e.target.value}))}><option>جميع الشركات</option><option>الشركات الفعالة</option><option>الشركات التجريبية</option><option>التراخيص القريبة من الانتهاء</option></select></label><label className="admin-form-field">نص الرسالة<textarea value={draft.body} onChange={e=>setDraft(v=>({...v,body:e.target.value}))} rows={6} maxLength={1200} placeholder="اكتبي نص الإعلان..."/></label><div className="admin-compose-footer"><small>{draft.body.length} / 1200 حرف</small><div><button className="btn light" onClick={()=>add('draft')}><Save size={16}/> حفظ مسودة</button><button className="btn blue" onClick={()=>add('published')}><Megaphone size={16}/> نشر تجريبي</button></div></div><DemoCallout>إرسال WhatsApp أو SMS أو Push Notifications الفعلي غير مفعّل. زر النشر يغيّر حالة الإعلان داخل الواجهة فقط.</DemoCallout></section>
      <section className="panel admin-section-panel"><div className="admin-panel-bar"><div><h2>التعميمات السابقة</h2><p>السجل التجريبي للمسودات والإعلانات</p></div><span className="admin-count">{items.length} عناصر</span></div><div className="admin-toolbar admin-bulletin-tools"><SearchBox value={query} onChange={setQuery} placeholder="بحث بعنوان التعميم"/><select aria-label="حالة الإعلان" value={status} onChange={e=>setStatus(e.target.value as typeof status)}><option value="all">كل الحالات</option><option value="draft">المسودات</option><option value="published">المنشورة</option></select></div><div className="admin-bulletins">{list.map(x=><article className="admin-bulletin" key={x.id}><div className="admin-record-head"><div><strong>{x.title}</strong><small>{x.date} · {x.audience}</small></div><StatePill kind={x.status} label={x.status==='draft'?'مسودة':'منشور تجريبياً'}/></div><p>{x.body}</p>{x.status==='draft'&&<button className="btn light small" onClick={()=>{setItems(old=>old.map(i=>i.id===x.id?{...i,status:'published'}:i));onInfo('تم نشر المسودة في بيانات العرض فقط.');}}>نشر المسودة تجريبياً</button>}</article>)}</div>{list.length===0&&<Empty/>}</section></div>
  </>;
}

