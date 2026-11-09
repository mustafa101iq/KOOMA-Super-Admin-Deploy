import {useCallback,useEffect,useRef,useState} from 'react';
import {Megaphone} from 'lucide-react';
import {contentApi,type Announcement,type AnnouncementInput} from '../../../core/api/operations.live';
import {PlatformApiError,validationFields} from '../../../core/api/client';
import {PageMasthead,Empty} from './shared';
import {AnnouncementsPage} from './AnnouncementsPage';
const audiences=['جميع الشركات','الشركات الفعالة','الشركات التجريبية','التراخيص القريبة من الانتهاء'];
const blank:AnnouncementInput={title:'',body:'',audience:audiences[0]};
export function LiveAnnouncements({token,canManage}:{token:string;canManage:boolean}){
 const [demo,setDemo]=useState(false),[items,setItems]=useState<Announcement[]>([]),[draft,setDraft]=useState(blank),[editing,setEditing]=useState<string|null>(null),[deleting,setDeleting]=useState<Announcement|null>(null),[query,setQuery]=useState(''),[loading,setLoading]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[fields,setFields]=useState<Record<string,string[]>>({});
 const locked=useRef(false),generation=useRef(0);
 const load=useCallback(async()=>{const current=++generation.current;setLoading(true);setError('');try{const result=await contentApi.announcements(token);if(current===generation.current)setItems(result);}catch(e){if(current===generation.current)setError(e instanceof Error?e.message:'تعذر تحميل التعميمات');}finally{if(current===generation.current)setLoading(false);}},[token]);
 useEffect(()=>{if(canManage)void load();return()=>{generation.current++;};},[canManage,load]);
 async function save(){
  if(locked.current||!canManage)return;
  const input={...draft,title:draft.title.trim(),body:draft.body.trim()};
  if(input.title.length<4||input.title.length>200||input.body.length<10||input.body.length>1200){setError('العنوان من 4 إلى 200 حرف والنص من 10 إلى 1200 حرف.');return;}
  if(!editing&&!window.confirm('إرسال تعميم فعلي إلى حسابات المالكين المحددين داخل التطبيق؟'))return;
  locked.current=true;setBusy(true);setError('');setFields({});setNotice('');
  try{if(editing)await contentApi.edit(token,editing,input);else await contentApi.publish(token,input);setDraft(blank);setEditing(null);setNotice('حُفظ التعميم على الخادم. لا يمثل ذلك إثبات وصول Push أو SMS.');await load();}
  catch(e){setError(e instanceof Error?e.message:'تعذر الحفظ');if(e instanceof PlatformApiError)setFields(validationFields(e.details));}finally{locked.current=false;setBusy(false);}
 }
 async function remove(){if(!deleting||locked.current||!canManage)return;locked.current=true;setBusy(true);try{await contentApi.remove(token,deleting.id);if(editing===deleting.id){setEditing(null);setDraft(blank);}setDeleting(null);setNotice('حُذف التعميم من الخادم.');await load();}catch(e){setError(e instanceof Error?e.message:'تعذر الحذف');}finally{locked.current=false;setBusy(false);}}
 const filtered=items.filter(x=>`${x.title} ${x.body}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
 return <><button className="btn light" disabled={busy} onClick={()=>setDemo(v=>!v)}>{demo?'العودة إلى خدمة التعميمات':'فتح المعاينة التجريبية المنفصلة'}</button>{demo?<AnnouncementsPage onInfo={setNotice}/>:<>
 <PageMasthead dataSource="api" theme="announcements" icon={Megaphone} eyebrow="BROADCAST / 05" title="استوديو التعميمات" description="تعميمات داخل التطبيق لحسابات المالكين؛ لا إرسال WhatsApp أو SMS أو إثبات Push." metric={error?'غير متاح':String(items.length)} metricLabel={error?'تعذر تحميل الخدمة':'تعميمات ضمن نتيجة الخادم'}/>
 {!canManage?<p role="status" className="admin-demo-callout">تحتاج هذه الخدمة صلاحية manageTenants.</p>:<>
 <button className="btn light" disabled={loading||busy} onClick={()=>void load()}>تحديث</button>{loading&&<p role="status">جارٍ تحميل التعميمات...</p>}{error&&<p role="alert" className="error">{error}</p>}
 <div className="admin-editor-grid"><section className="panel admin-section-panel"><h2>{editing?'تعديل التعميم':'إنشاء تعميم'}</h2><label className="admin-form-field">عنوان التعميم<input disabled={busy} maxLength={200} value={draft.title} onChange={e=>{setDraft({...draft,title:e.target.value});setFields({...fields,title:[]});}}/>{fields.title?.map(x=><small role="alert" key={x}>{x}</small>)}</label>
 <label className="admin-form-field">نص الرسالة<textarea disabled={busy} rows={6} maxLength={1200} value={draft.body} onChange={e=>{setDraft({...draft,body:e.target.value});setFields({...fields,body:[]});}}/>{fields.body?.map(x=><small role="alert" key={x}>{x}</small>)}</label>
 <label className="admin-form-field">الجهات المستهدفة<select disabled={busy||!!editing} value={draft.audience} onChange={e=>setDraft({...draft,audience:e.target.value})}>{audiences.map(x=><option key={x}>{x}</option>)}</select></label>{editing&&<p>التعديل يغيّر النص للمستلمين السابقين؛ لا يعيد تحديد الجمهور.</p>}
 <button className="btn blue" disabled={busy} onClick={()=>void save()}>{busy?'جارٍ التنفيذ...':editing?'حفظ التعديل':'إرسال داخل التطبيق'}</button>{editing&&<button className="btn light" disabled={busy} onClick={()=>{setEditing(null);setDraft(blank);setFields({});}}>إلغاء التعديل</button>}</section>
 <section className="panel admin-section-panel"><h2>التعميمات المحفوظة</h2><input aria-label="بحث بالتعميمات" value={query} onChange={e=>setQuery(e.target.value)}/>{!loading&&!error&&!filtered.length&&<Empty/>}{filtered.map(x=><article className="admin-bulletin" key={x.id}><strong>{x.title}</strong><p>{x.body}</p><small>{x.audience} · {x.recipients} مستلم · {x.date.slice(0,10)} · منشور</small><div className="kooma-live-actions"><button className="btn light" disabled={busy} onClick={()=>{setEditing(x.id);setDraft({title:x.title,body:x.body,audience:audiences[0]});setFields({});setError('');}}>تعديل</button><button className="btn light" disabled={busy} onClick={()=>setDeleting(x)}>حذف</button></div></article>)}</section></div><p>القراءة محدودة بما يرجعه الخادم من آخر 3000 إشعار مجمّع؛ لا يدعم العقد مسودات أو صفحات.</p></>}
 </>}{notice&&<p role="status">{notice}</p>}{deleting&&<div className="modal-backdrop"><section className="modal compact-modal" role="alertdialog" aria-modal="true" aria-label="تأكيد حذف التعميم"><div className="modal-body"><h2>حذف التعميم؟</h2><p>{deleting.title}</p>{error&&<p role="alert">{error}</p>}</div><div className="modal-footer"><button disabled={busy} className="btn light" onClick={()=>setDeleting(null)}>إلغاء</button><button disabled={busy} className="btn blue" onClick={()=>void remove()}>تأكيد الحذف</button></div></section></div>}</>;
}
