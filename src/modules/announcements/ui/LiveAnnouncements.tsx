import {audiences,blank} from '../models/announcement.form';
import {useLiveAnnouncementsController} from '../controllers/useLiveAnnouncementsController';
import {Megaphone, PencilLine, RefreshCcw, Send, Trash2, X} from 'lucide-react';
import {PageMasthead,Empty,SearchBox,StatePill} from '../../../shared/ui/platformSections';
import {announcementStatusLabel} from '../models/announcement.normalize';
import {ServiceState} from '../../../shared/ui/ServiceState';
import {DateText,formatCount} from '../../../shared/format/index';
import {audienceCount,type AudienceCompany} from '../models/announcement.request';

export function LiveAnnouncements({token,canManage,companies=[]}:{token:string;canManage:boolean;/** Used to resolve the audience choice to real company ids. */companies?:AudienceCompany[]}){
 const c=useLiveAnnouncementsController({token,canManage,companies});
 const {items,draft,setDraft,editing,setEditing,deleting,setDeleting,confirming,setConfirming,query,setQuery,loading,busy,loadError,error,setError,notice,fields,setFields,load,save,commit,remove,filtered}=c;
 return <>
  <PageMasthead dataSource="api" theme="announcements" icon={Megaphone} eyebrow="BROADCAST / 05" title="استوديو التعميمات"
   description="تعميمات داخل التطبيق لحسابات مالكي الشركات، مباشرة من الخادم؛ لا إرسال WhatsApp أو SMS أو إثبات Push."
   metric={loadError?'غير متاح':formatCount(items.length)} metricLabel={loadError?'تعذر تحميل الخدمة':'تعميمات محفوظة على الخادم'}/>
  {!canManage?<div className="kf-service-state is-error" role="status"><strong>لا تملكين صلاحية</strong><span>تحتاج هذه الخدمة صلاحية manageTenants.</span></div>:<>
  {loadError&&<ServiceState error={loadError} onRetry={()=>void load()} busy={loading}/>}
  {notice&&<p role="status" className="kooma-live-success">{notice}</p>}
  <div className="admin-editor-grid">
   <section className="panel admin-section-panel admin-compose" aria-labelledby="compose-title">
    <div className="admin-panel-bar"><div><h2 id="compose-title">{editing?'تعديل التعميم':'إنشاء تعميم جديد'}</h2><p>{editing?'التعديل يغيّر النص للمستلمين السابقين؛ لا يعيد تحديد الجمهور.':'حددي العنوان والجمهور ثم أرسلي داخل التطبيق.'}</p></div><Megaphone size={22} aria-hidden="true"/></div>
    <label className="admin-form-field">عنوان التعميم<input disabled={busy} maxLength={200} value={draft.title} placeholder="مثال: تنبيه مهم بشأن التراخيص" onChange={e=>{setDraft({...draft,title:e.target.value});setFields({...fields,title:[]});}}/>{fields.title?.map(x=><small className="error" role="alert" key={x}>{x}</small>)}</label>
    <label className="admin-form-field">الجهات المستهدفة<select disabled={busy||!!editing} value={draft.audience} onChange={e=>setDraft({...draft,audience:e.target.value})}>{audiences.map(x=><option key={x} value={x}>{x} ({formatCount(audienceCount(x,companies))})</option>)}</select>{fields.audience?.map(x=><small className="error" role="alert" key={x}>{x}</small>)}</label>
    <label className="admin-form-field">نص الرسالة<textarea disabled={busy} rows={6} maxLength={1200} value={draft.body} placeholder="اكتبي نص التعميم..." onChange={e=>{setDraft({...draft,body:e.target.value});setFields({...fields,body:[]});}}/>{fields.body?.map(x=><small className="error" role="alert" key={x}>{x}</small>)}</label>
    <div className="admin-compose-footer"><small>{formatCount(draft.body.length)} / {formatCount(1200)} حرف</small><div>
     {editing&&<button type="button" className="btn light" disabled={busy} onClick={()=>{setEditing(null);setDraft(blank);setFields({});setError('');}}>إلغاء التعديل</button>}
     <button type="button" className="btn blue" disabled={busy} onClick={save}>{editing?<PencilLine size={16} aria-hidden="true"/>:<Send size={16} aria-hidden="true"/>}{busy&&!confirming?'جارٍ التنفيذ...':editing?'حفظ التعديل':'إرسال داخل التطبيق'}</button>
    </div></div>
    {error&&!confirming&&!deleting&&<p role="alert" className="kooma-live-error">{error}</p>}
   </section>
   <section className="panel admin-section-panel" aria-labelledby="saved-title">
    <div className="admin-panel-bar"><div><h2 id="saved-title">التعميمات المرسلة</h2><p>القراءة محدودة بما يرجعه الخادم؛ لا يدعم العقد مسودات.</p></div><button type="button" className="btn light small" disabled={loading||busy} onClick={()=>void load()}><RefreshCcw size={15} aria-hidden="true"/> تحديث</button></div>
    <div className="admin-toolbar admin-bulletin-tools"><SearchBox value={query} onChange={setQuery} placeholder="بحث بعنوان أو نص التعميم"/></div>
    {loading&&<p role="status" className="kooma-live-muted">جارٍ تحميل التعميمات...</p>}
    {!loading&&!loadError&&!filtered.length&&<Empty title={items.length?'ماكو تعميمات تطابق البحث':'لا توجد تعميمات على الخادم بعد'}/>}
    <div className="admin-bulletins">{filtered.map(x=><article className="admin-bulletin" key={x.id}>
     <div className="admin-record-head"><div><strong>{x.title}</strong><small>{x.audience||'—'}{x.recipients!==null&&<> · {formatCount(x.recipients)} مستلم</>} · <DateText value={x.date}/>{x.author&&<> · {x.author}</>}</small></div><StatePill kind={x.status==='published'?'published':'draft'} label={announcementStatusLabel[x.status]??x.status}/></div>
     <p>{x.body}</p>
     <div className="kooma-live-actions"><button type="button" className="btn light small" disabled={busy} onClick={()=>{setEditing(x.id);setDraft({title:x.title,body:x.body,audience:audiences.includes(x.audience)?x.audience:audiences[0]});setFields({});setError('');}}><PencilLine size={14} aria-hidden="true"/> تعديل</button><button type="button" className="btn light small" disabled={busy} onClick={()=>{setError('');setDeleting(x);}}><Trash2 size={14} aria-hidden="true"/> حذف</button></div>
    </article>)}</div>
   </section>
  </div></>}
  {confirming&&<div className="modal-backdrop" dir="rtl" onMouseDown={e=>{if(e.target===e.currentTarget&&!busy)setConfirming(false);}}><section className="modal compact-modal" role="alertdialog" aria-modal="true" aria-labelledby="announce-confirm-title">
   <div className="modal-header"><div><h2 id="announce-confirm-title">تأكيد إرسال التعميم</h2><p>سيصل داخل التطبيق إلى حسابات المالكين: {draft.audience} — {formatCount(audienceCount(draft.audience,companies))} شركة</p></div><button type="button" className="icon-btn" aria-label="إغلاق" disabled={busy} onClick={()=>setConfirming(false)}><X size={18}/></button></div>
   <div className="modal-body"><p><strong>{draft.title.trim()}</strong></p><p className="admin-ticket-description">{draft.body.trim()}</p>{error&&<p role="alert" className="kooma-live-error">{error}</p>}</div>
   <div className="modal-footer"><button type="button" className="btn light" disabled={busy} onClick={()=>setConfirming(false)}>إلغاء</button><button type="button" className="btn blue" disabled={busy} onClick={()=>void commit()}><Send size={16} aria-hidden="true"/>{busy?'جارٍ الإرسال...':'تأكيد الإرسال'}</button></div>
  </section></div>}
  {deleting&&<div className="modal-backdrop" dir="rtl" onMouseDown={e=>{if(e.target===e.currentTarget&&!busy)setDeleting(null);}}><section className="modal compact-modal" role="alertdialog" aria-modal="true" aria-labelledby="announce-delete-title">
   <div className="modal-header"><div><h2 id="announce-delete-title">حذف التعميم؟</h2><p>يُحذف من الخادم ولا يمكن التراجع.</p></div><button type="button" className="icon-btn" aria-label="إغلاق" disabled={busy} onClick={()=>setDeleting(null)}><X size={18}/></button></div>
   <div className="modal-body"><p><strong>{deleting.title}</strong></p>{error&&<p role="alert" className="kooma-live-error">{error}</p>}</div>
   <div className="modal-footer"><button type="button" disabled={busy} className="btn light" onClick={()=>setDeleting(null)}>إلغاء</button><button type="button" disabled={busy} className="btn kooma-danger-button" onClick={()=>void remove()}><Trash2 size={16} aria-hidden="true"/>{busy?'جارٍ الحذف...':'تأكيد الحذف'}</button></div>
  </section></div>}
 </>;
}
