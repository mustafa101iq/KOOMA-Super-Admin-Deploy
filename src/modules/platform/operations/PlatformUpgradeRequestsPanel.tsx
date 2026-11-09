import {useCallback,useEffect,useState} from 'react';
import {CheckCircle2,ClipboardList,RefreshCcw,ShieldAlert,XCircle} from 'lucide-react';
import {operationsApi,type PlatformUpgradeRequest} from '../../../core/api/operations.live';

const statuses:Record<string,string>={pending:'بانتظار القرار',approved:'مقبول',rejected:'مرفوض'};
export function PlatformUpgradeRequestsPanel({token,canReview,onChange}:{token:string;canReview:boolean;onChange?:()=>void}) {
  const [items,setItems]=useState<PlatformUpgradeRequest[]>([]);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState<string|null>(null);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [filter,setFilter]=useState<'all'|'pending'|'approved'|'rejected'>('pending');
  const [confirm,setConfirm]=useState<{item:PlatformUpgradeRequest;action:'approve'|'reject'}|null>(null);
  const [note,setNote]=useState('');
  const [endsAt,setEndsAt]=useState('');
  const today=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Baghdad'});
  const load=useCallback(async()=>{setLoading(true);setError('');try{setItems(await operationsApi.upgrades(token));}catch(e){setError(e instanceof Error?e.message:'فشل تحميل طلبات الترقية');}finally{setLoading(false);}},[token]);
  useEffect(()=>{void load();},[load]);
  const view=items.filter(x=>filter==='all'||x.status===filter);
  const pending=items.filter(x=>x.status==='pending').length;
  async function apply(){
    if(!confirm||busy)return;
    const {item,action}=confirm;
    if(action==='approve'&&endsAt&&endsAt<=today){setError('تاريخ النهاية يجب أن يكون بعد اليوم.');return;}
    try {
      setBusy(item.id);setError('');setNotice('');
      if(action==='approve')await operationsApi.approve(token,item.id,note.trim(),endsAt||undefined);
      else await operationsApi.reject(token,item.id,note.trim());
      setConfirm(null);setNote('');setNotice(action==='approve'?'تمت الموافقة على طلب الترقية في الخادم.':'تم رفض طلب الترقية في الخادم.');
      await load();onChange?.();
    }catch(e){setError(e instanceof Error?e.message:'فشل تنفيذ القرار');}finally{setBusy(null);}
  }
  return <section className="panel kooma-live-panel" dir="rtl">
    <div className="kooma-live-heading"><div><span className="kooma-live-eyebrow">LIVE · PLATFORM API</span><h2><ClipboardList size={21}/> طلبات ترقية اشتراكات الشركات</h2><p>إدارة طلبات ترقية خطط المنصة نفسها، وليس مدفوعات مشتركي الإنترنت. معلّقة: {pending}</p></div><button className="btn light" type="button" onClick={()=>void load()} disabled={loading||!!busy}><RefreshCcw size={16}/> تحديث</button></div>
    <div className="kooma-live-tabs" role="group" aria-label="فلترة طلبات الترقية">{([{key:'pending',name:'المعلّقة'},{key:'all',name:'الكل'},{key:'approved',name:'المقبولة'},{key:'rejected',name:'المرفوضة'}] as const).map(x=><button type="button" key={x.key} className={filter===x.key?'selected':''} onClick={()=>setFilter(x.key)}>{x.name}</button>)}</div>
    {error&&<p role="alert" className="kooma-live-error">{error}</p>}
    {notice&&<p role="status" className="kooma-live-success">{notice}</p>}
    {loading?<p>جارٍ جلب طلبات الترقية من الخادم...</p>:view.length===0?<p className="kooma-live-muted">لا توجد طلبات في هذا التصنيف.</p>:<div className="kooma-live-records">{view.map(x=><article className="kooma-live-record" key={x.id}><div><strong>{x.tenant?.name??'شركة غير معروفة'}</strong><small dir="ltr">{x.id}</small><p>من <b dir="ltr">{x.current_plan_id}</b> إلى <b dir="ltr">{x.requested_plan_id}</b></p><small>{x.note || 'بدون ملاحظة'} · {new Date(x.created_at).toLocaleDateString('ar-IQ')}</small></div><div className="kooma-live-actions"><span className="kooma-live-state">{statuses[x.status]??x.status}</span>{x.status==='pending'&&canReview&&<><button type="button" disabled={!!busy} className="btn blue" onClick={()=>{setConfirm({item:x,action:'approve'});setNote('');setEndsAt('');setError('');}}><CheckCircle2 size={16}/> موافقة</button><button type="button" disabled={!!busy} className="btn light" onClick={()=>{setConfirm({item:x,action:'reject'});setNote('');setEndsAt('');setError('');}}><XCircle size={16}/> رفض</button></>}</div></article>)}</div>}
    {!canReview&&<p className="kooma-live-muted"><ShieldAlert size={15}/> الحساب لا يمتلك صلاحية اعتماد الطلبات.</p>}
    {confirm&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget&&!busy)setConfirm(null);}}><section className="modal compact-modal kooma-live-dialog" role="alertdialog" aria-modal="true" aria-labelledby="upgrade-confirm-title"><div className="modal-header"><h2 id="upgrade-confirm-title">{confirm.action==='approve'?'تأكيد الموافقة':'تأكيد الرفض'}</h2></div><div className="modal-body"><p>الشركة: <strong>{confirm.item.tenant.name}</strong> — الخطة المطلوبة: <strong>{confirm.item.requested_plan_id}</strong></p><p className="kooma-live-muted">الموافقة تغيّر الاشتراك فعلياً. إذا تُرك تاريخ النهاية فارغاً وكان الاشتراك منتهياً يمدده Backend شهراً تلقائياً، وقد يعيد تفعيل الشركة المعلقة. لا تسجّل دفعة أو فاتورة.</p><label className="admin-form-field">{confirm.action==='approve'?'ملاحظة (اختياري)':'سبب الرفض (اختياري)'}<textarea rows={3} value={note} onChange={e=>setNote(e.target.value)} /></label>{confirm.action==='approve'&&<label className="admin-form-field">تاريخ نهاية اختياري<input type="date" min={today} value={endsAt} onChange={e=>setEndsAt(e.target.value)}/></label>}{error&&<p role="alert" className="kooma-live-error">{error}</p>}</div><div className="modal-footer"><button type="button" className="btn light" disabled={!!busy} onClick={()=>setConfirm(null)}>إلغاء</button><button type="button" className="btn blue" disabled={!!busy} onClick={()=>void apply()}>{busy?'جارٍ التنفيذ...':'تأكيد'}</button></div></section></div>}
  </section>;
}
