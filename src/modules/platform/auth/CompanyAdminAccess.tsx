import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  Building2, ShieldCheck, Eye, EyeOff, LockKeyhole, UserRound, LogIn,
  MoreHorizontal, PauseCircle, PlayCircle, CalendarDays,
  KeyRound, X, AlertTriangle, Check, Info,
} from 'lucide-react';
import type { Company } from '../../../mocks/data';
import '../../../shared/theme/companyAdminAccess.css';

export type CompanyActionKind = 'suspend' | 'resume' | 'trial' | 'reset';

/** Authenticates against the Platform API. Never provides a Demo bypass. */
export function SuperAdminLogin({ onLogin, message }: {
  onLogin: (identifier: string, password: string) => Promise<void>;
  message?: string;
}) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if(identifier.trim().length<3||password.length<8){setError('اسم الدخول 3 أحرف على الأقل وكلمة المرور 8 أحرف على الأقل.');return;}
    setBusy(true); setError('');
    try { await onLogin(identifier.trim(), password); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'تعذر تسجيل الدخول.'); }
    finally { setBusy(false); setPassword(''); }
  }
  return <main className="kooma-login-screen" dir="rtl">
    <div className="kooma-login-side" aria-hidden="true">
      <span className="login-sphere"><Building2 size={44} strokeWidth={1.5}/></span>
      <strong>KOOMA ISP</strong><p>إدارة مركزية واحدة لشركات الإنترنت وتراخيص المنصة</p>
      <div className="login-dots"><span/><span/><span/></div>
    </div>
    <section className="kooma-login-card" aria-labelledby="login-heading">
      <div className="kooma-login-brand"><span><ShieldCheck size={24}/></span><div><strong>KOOMA <em>ISP OS</em></strong><small>لوحة الإدارة المركزية</small></div></div>
      <div className="login-head"><span className="login-eyebrow">بوابة مدير المنصة</span><h1 id="login-heading" className="kooma-page-heading"><span className="kooma-heading-icon" aria-hidden="true"><LockKeyhole size={23}/></span><span>تسجيل الدخول</span></h1><p>سجّلي الدخول بحساب الإدارة المخوّل للوصول إلى لوحة KOOMA المركزية.</p></div>
      <form onSubmit={handleLogin} className="kooma-login-form">
        <label>اسم المستخدم أو رقم الهاتف <span className="login-control"><input className="login-real-input" autoComplete="username" value={identifier} onChange={e=>setIdentifier(e.target.value)} placeholder="رقم الهاتف أو اسم المستخدم" dir="rtl" required disabled={busy}/><UserRound size={18} className="login-credential-icon"/></span></label>
        <label>كلمة المرور <span className="login-control"><input className="login-real-input login-password-input" minLength={8} autoComplete="current-password" type={showPassword?'text':'password'} value={password} onChange={e=>setPassword(e.target.value)} placeholder="كلمة المرور" dir="rtl" required disabled={busy}/><LockKeyhole size={18} className="login-credential-icon"/><button className="login-eye" type="button" aria-label={showPassword?'إخفاء كلمة المرور':'إظهار كلمة المرور'} onClick={()=>setShowPassword(v=>!v)}>{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></span></label>
        <button type="submit" disabled={busy} className="btn blue full login-submit"><LogIn size={17}/>{busy?'جارٍ التحقق من الحساب...':'تسجيل الدخول'}</button>
      </form>
      {(error || message) && <p className="kooma-login-hint" role="alert"><Info size={16}/>{error || message}</p>}
      <p className="login-footer">الاتصال المحلي مخصّص للتطوير؛ استخدمي HTTPS عند نشر المنصة. لا تُخزَّن بيانات الجلسة في localStorage.</p>
    </section>
  </main>;
}

export function CompanyActionMenu({ company, onSelect }: {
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
  return <>
    <button type="button" ref={buttonRef} className="btn light small kooma-company-more" aria-label={`إجراءات ${company.name}`} aria-haspopup="menu" aria-expanded={open} onClick={toggle}><MoreHorizontal size={19}/> <span>إجراءات</span></button>
    {open && createPortal(<div ref={menuRef} role="menu" aria-label={`إجراءات ${company.name}`} className="kooma-action-list" style={coords} dir="rtl">
      <div className="kooma-action-company"><strong>{company.name}</strong><small dir="ltr">{company.id}</small></div>
      {actions.map(({kind,name,icon:Icon,danger})=><button type="button" role="menuitem" className={danger?'kooma-danger-item':''} key={kind} onClick={()=>{setOpen(false);onSelect(kind);}}><Icon size={18}/>{name}</button>)}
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
      <div className="modal-header"><div><h2 id="company-access-title">{labels[action]}</h2><p>{company.name} · {company.id}</p></div><button type="button" className="icon-btn" disabled={busy} aria-label="إغلاق" onClick={onClose}><X size={20}/></button></div>
      <div className="modal-body kooma-access-body">
        {action==='trial' && <>
          <p>حددي مدة الفترة التجريبية. يبدأ احتسابها من تاريخ تنفيذ الطلب في النظام.</p>
          <label className="kooma-access-field">مدة التجربة بالأيام<input type="number" disabled={busy} min={1} max={90} step={1} value={days} onChange={e=>setDays(Number(e.target.value))}/></label>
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
