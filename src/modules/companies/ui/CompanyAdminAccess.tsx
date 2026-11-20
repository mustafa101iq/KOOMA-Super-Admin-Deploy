import type {PlatformUser} from '../../../core/api/api.types';
import {hasPermission} from '../../../core/auth/permissions';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {UserRound, MoreHorizontal, PauseCircle, PlayCircle, CalendarDays, KeyRound, X, AlertTriangle, Check, Info} from 'lucide-react';
import type {Company} from '../models/company.response';
import '../../../shared/theme/companyAdminAccess.css';
import {Ltr,NumberInput} from '../../../shared/format/index';

import type {CompanyActionKind} from '../models/company.action';
export type {CompanyActionKind} from '../models/company.action';

export function CompanyActionMenu({ user,company, onSelect }: {
  user:PlatformUser;
  company: Company; onSelect: (action: CompanyActionKind) => void;
}) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({top:0,left:0});
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if (!open) return;
    const close = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!buttonRef.current?.contains(target) && !menuRef.current?.contains(target)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key==='Escape') setOpen(false); };
    const closeOnScroll = () => setOpen(false);
    document.addEventListener('pointerdown',close);
    window.addEventListener('keydown',closeOnEscape);
    window.addEventListener('scroll',closeOnScroll,true);
    window.addEventListener('resize',closeOnScroll);
  return ()=>{document.removeEventListener('pointerdown',close);window.removeEventListener('keydown',closeOnEscape);window.removeEventListener('scroll',closeOnScroll,true);window.removeEventListener('resize',closeOnScroll);};
  },[open]);
  function toggle() {
    if (!open && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      const width=245;
      const left=Math.min(Math.max(12,rect.right-width),window.innerWidth-width-12);
      const top=rect.bottom+250>window.innerHeight ? Math.max(12,rect.top-230) : rect.bottom+6;
      setCoords({top,left});
    }
    setOpen(v=>!v);
  }
  const actions: {kind:CompanyActionKind;name:string;icon:typeof PauseCircle;danger?:boolean}[] = [
    company.status==='suspended'
      ? {kind:'resume',name:'إعادة تفعيل الترخيص',icon:PlayCircle}
      : {kind:'suspend',name:'إيقاف ترخيص الشركة',icon:PauseCircle,danger:true},
    {kind:'trial',name:'منح تجربة مجانية',icon:CalendarDays},
    {kind:'reset',name:'إعادة تعيين كلمة مرور المالك',icon:KeyRound},
  ];
    if(!hasPermission(user,'manageTenants')&&!hasPermission(user,'manageSubscriptions'))return null;
  return <>
    <button type="button" ref={buttonRef} className="btn light small kooma-company-more" aria-label={`إجراءات ${company.name}`} aria-haspopup="menu" aria-expanded={open} onClick={toggle}><MoreHorizontal size={19}/> <span>إجراءات</span></button>
    {open && createPortal(<div ref={menuRef} role="menu" aria-label={`إجراءات ${company.name}`} className="kooma-action-list" style={coords} dir="rtl">
      <div className="kooma-action-company"><strong>{company.name}</strong><small><Ltr>{company.id}</Ltr></small></div>
      {actions.filter(a=>hasPermission(user,a.kind==='trial'?'manageSubscriptions':'manageTenants')).map(({kind,name,icon:Icon,danger})=><button type="button" role="menuitem" className={danger?'kooma-danger-item':''} key={kind} onClick={()=>{setOpen(false);onSelect(kind);}}><Icon size={18}/>{name}</button>)}
    </div>,document.body)}
  </>;
}

export function CompanyActionDialog({ company, action, onClose, onConfirm }: {
  company:Company;action:CompanyActionKind;onClose:()=>void;onConfirm:(days:number,reason:string)=>Promise<void>;
}) {
  const [days,setDays] = useState(7);
  const [reason,setReason] = useState('');
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);
  const [resetConfirmed,setResetConfirmed] = useState(false);
  useEffect(()=>{
    const close=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!busy)onClose();};
    document.addEventListener('keydown',close);
    return ()=>document.removeEventListener('keydown',close);
  },[onClose,busy]);
  const labels:Record<CompanyActionKind,string>={suspend:'إيقاف ترخيص الشركة',resume:'إعادة تفعيل الشركة',trial:'منح فترة تجريبية',reset:'إعادة تعيين كلمة مرور المالك'};
  async function save() {
    if (busy)return;
    setError('');
    if (action==='trial' && company.subscriptionStatus==='active'){setError('الشركة لديها اشتراك مدفوع فعال. ما نكدر نستبدله بتجربة مجانية.');return;}
    if(action==='reset'&&!resetConfirmed){setError('لازم تؤكدين إعادة تعيين كلمة مرور المالك.');return;}
    if (action==='trial' && (!Number.isInteger(days)||days<1||days>90)) {setError('المدة لازم تكون من يوم واحد إلى 90 يوم.');return;}
    if (action==='suspend' && reason.trim().length<5) {setError('اكتبي سبب الإيقاف (5 أحرف على الأقل) لسجل التدقيق.');return;}
    setBusy(true);
    try{await onConfirm(days,reason.trim());}
    catch(cause){setError(cause instanceof Error?cause.message:'تعذر تنفيذ الإجراء.');}
    finally{setBusy(false);}
  }
  return <div className="modal-backdrop" onMouseDown={e=>{if(!busy&&e.target===e.currentTarget)onClose();}} dir="rtl">
    <section className="modal compact-modal kooma-access-modal" role="dialog" aria-modal="true" aria-labelledby="company-access-title">
      <div className="modal-header"><div><h2 id="company-access-title">{labels[action]}</h2><p>{company.name} · <Ltr>{company.id}</Ltr></p></div><button type="button" className="icon-btn" disabled={busy} aria-label="إغلاق" onClick={onClose}><X size={20}/></button></div>
      <div className="modal-body kooma-access-body">
        {action==='trial' && <>
          <p>حددي مدة الفترة التجريبية. يبدأ احتسابها من تاريخ تنفيذ الطلب في النظام.</p>
          <label className="kooma-access-field">مدة التجربة بالأيام<NumberInput disabled={busy} min={1} max={90} maxDigits={2} value={days} onValueChange={v=>setDays(v??0)}/></label>
          <div className="kooma-day-buttons">{[3,7,14,30].map(n=><button type="button" key={n} disabled={busy} className={days===n?'selected':''} onClick={()=>setDays(n)}>{n} أيام</button>)}</div>
          {company.subscriptionStatus==='active'&&<p className="kooma-access-caution"><AlertTriangle size={17}/> تملك الشركة اشتراكاً مدفوعاً فعّالاً؛ لا يمكن استبداله بفترة تجريبية.</p>}
          {company.status==='suspended'&&<p className="kooma-access-caution"><Info size={17}/> قد يؤدي بدء الفترة التجريبية إلى تغيير حالة الشركة واشتراكها الحالي. راجعي التفاصيل قبل التأكيد.</p>}
        </>}
        {action==='suspend' && <><p>سيتم تعليق ترخيص الشركة في منصة KOOMA. هذا الإجراء لا يرسل أمراً مباشراً إلى أجهزة الشبكة لإيقاف الإنترنت.</p><label className="kooma-access-field">سبب الإيقاف<textarea disabled={busy} rows={3} value={reason} onChange={e=>setReason(e.target.value)} placeholder="مثلاً: تأخر تسديد الترخيص"/></label></>}
        {action==='resume' && <p>سيتم رفع الإيقاف الإداري عن الشركة. إعادة التفعيل لا تمدّد تاريخ انتهاء الترخيص.</p>}
        {action==='reset' && <><div className="kooma-reset-ident"><UserRound size={21}/><span>مالك الشركة</span><strong>{company.owner}</strong></div><p>سيتم إنشاء كلمة مرور مؤقتة جديدة لحساب المالك، وتُعرض مرة واحدة بعد نجاح العملية. تحققي من هوية المالك وشاركيها معه بطريقة آمنة.</p></>}
        {action==='reset'&&<label className="kooma-access-field"><input type="checkbox" checked={resetConfirmed} disabled={busy} onChange={e=>setResetConfirmed(e.target.checked)}/> أؤكد أني مخوّلة لإعادة تعيين كلمة مرور المالك</label>}
        {error&&<p role="alert" className="kooma-access-error">{error}</p>}
        <div className="demo-warning"><Info size={17}/> تنبيه: تأكيد العملية سيُحدّث بيانات الشركة فعلياً على الخادم.</div>
      </div>
      <div className="modal-footer"><button className="btn light" disabled={busy} type="button" onClick={onClose}>إلغاء</button><button className={`btn ${action==='suspend'?'kooma-danger-button':'blue'}`} disabled={busy||(action==='trial'&&company.subscriptionStatus==='active')||(action==='reset'&&!resetConfirmed)} type="button" onClick={()=>{void save();}}><Check size={16}/>{busy?'جارٍ التنفيذ...':action==='trial'?'بدء الفترة التجريبية':action==='reset'?'إعادة تعيين كلمة المرور':action==='resume'?'تأكيد إعادة التفعيل':'تأكيد إيقاف الترخيص'}</button></div>
    </section>
  </div>;
}

/** Compatibility export during modular refactor. */
export {LoginPage as SuperAdminLogin} from '../../auth/ui/LoginPage';
