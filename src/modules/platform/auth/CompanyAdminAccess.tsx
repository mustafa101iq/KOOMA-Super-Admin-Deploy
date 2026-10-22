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

// Visual-only login. Do NOT ship as authentication. The actual sign-in
// must call an authenticated Super Admin endpoint before releasing this UI.
export function SuperAdminLogin({ onPreview }: { onPreview: () => void }) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [hint, setHint] = useState(false);
  function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setHint(true);
  }
  return <main className="kooma-login-screen" dir="rtl">
    <div className="kooma-login-side" aria-hidden="true">
      <span className="login-sphere"><Building2 size={44} strokeWidth={1.5}/></span>
      <strong>KOOMA ISP</strong>
      <p>إدارة مركزية واحدة لشركات الإنترنت وتراخيص المنصة</p>
      <div className="login-dots"><span/><span/><span/></div>
    </div>
    <section className="kooma-login-card" aria-labelledby="login-heading">
      <div className="kooma-login-brand"><span><ShieldCheck size={24}/></span><div><strong>KOOMA <em>ISP OS</em></strong><small>لوحة الإدارة المركزية</small></div></div>
      <div className="login-head"><span className="login-eyebrow">بوابة مدير المنصة</span><h1 id="login-heading" className="kooma-page-heading"><span className="kooma-heading-icon" aria-hidden="true"><LockKeyhole size={23} strokeWidth={1.9}/></span><span>تسجيل الدخول</span></h1><p>دخول مخصص لمسؤولي KOOMA، ومنفصل عن حسابات أصحاب الأبراج.</p></div>
      <form onSubmit={handleLogin} className="kooma-login-form">
        <label>اسم المستخدم أو رقم الهاتف <span className="login-control"><input className="login-real-input" autoComplete="username" value={identifier} onChange={e=>setIdentifier(e.target.value)} placeholder="رقم الهاتف أو اسم المستخدم" dir="rtl" required /><UserRound size={18} className="login-credential-icon"/></span></label>
        <label>كلمة المرور <span className="login-control"><input className="login-real-input login-password-input" autoComplete="current-password" type={showPassword?'text':'password'} value={password} onChange={e=>setPassword(e.target.value)} placeholder="كلمة المرور" dir="rtl" required/><LockKeyhole size={18} className="login-credential-icon"/><button className="login-eye" type="button" aria-label={showPassword?'إخفاء كلمة المرور':'إظهار كلمة المرور'} onClick={()=>setShowPassword(v=>!v)}>{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></span></label>
        <button type="submit" className="btn blue full login-submit"><LogIn size={17}/> تسجيل الدخول</button>
      </form>
      {hint && <p className="kooma-login-hint" role="status"><Info size={16}/> الربط مع API تسجيل الدخول غير متاح بعد. لم تُرسل بيانات الدخول إلى أي خادم.</p>}
      <div className="login-preview-box"><strong>وضع معاينة الواجهات</strong><small>الدخول أدناه للعرض المحلي فقط؛ لا يمنح صلاحية فعلية ولا يحمي البيانات.</small><button type="button" onClick={onPreview} className="btn light full">استعراض لوحة الإدارة التجريبية</button></div>
      <p className="login-footer">لا تستخدمين بيانات دخول حقيقية قبل إكمال الربط الآمن.</p>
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
  company:Company;action:CompanyActionKind;onClose:()=>void;onConfirm:(days:number,reason:string)=>void;
}) {
  const [days,setDays] = useState(7);
  const [reason,setReason] = useState('');
  const [error,setError] = useState('');
  useEffect(()=>{
    const close=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose();};
    document.addEventListener('keydown',close);
    return ()=>document.removeEventListener('keydown',close);
  },[onClose]);
  const labels:Record<CompanyActionKind,string>={suspend:'إيقاف ترخيص الشركة',resume:'إعادة تفعيل الشركة',trial:'منح تجربة مجانية',reset:'إعادة تعيين كلمة المرور'};
  function save() {
    if (action==='trial' && (!Number.isInteger(days)||days<1||days>90)) {setError('المدة لازم تكون من يوم واحد إلى 90 يوم.');return;}
    if (action==='suspend' && reason.trim().length<5) {setError('اكتبي سبب الإيقاف (5 أحرف على الأقل) لسجل التدقيق.');return;}
    onConfirm(days,reason.trim());
  }
  return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}} dir="rtl">
    <section className="modal compact-modal kooma-access-modal" role="dialog" aria-modal="true" aria-labelledby="company-access-title">
      <div className="modal-header"><div><h2 id="company-access-title">{labels[action]}</h2><p>{company.name} · {company.id}</p></div><button type="button" className="icon-btn" aria-label="إغلاق" onClick={onClose}><X size={20}/></button></div>
      <div className="modal-body kooma-access-body">
        {action==='trial' && <>
          <p>اختاري عدد أيام التجربة المجانية. مدتها تبدأ من يوم اعتماد الطلب في الخادم، وليس من تاريخ الجهاز.</p>
          <label className="kooma-access-field">مدة التجربة بالأيام<input type="number" min={1} max={90} step={1} value={days} onChange={e=>setDays(Number(e.target.value))}/></label>
          <div className="kooma-day-buttons">{[3,7,14,30].map(n=><button type="button" key={n} className={days===n?'selected':''} onClick={()=>setDays(n)}>{n} أيام</button>)}</div>
          {company.status==='active'&&<p className="kooma-access-caution"><AlertTriangle size={17}/> الشركة لديها اشتراك فعّال. ما يصير نلغي الاشتراك المدفوع ونعوّضه بتجربة مجاناً؛ لازم سياسة واضحة من التيم قبل ربط هذا الإجراء.</p>}
          {company.status==='suspended'&&<p className="kooma-access-caution"><Info size={17}/> منح تجربة لشركة موقوفة سيرجعها للوضع التجريبي داخل العرض فقط.</p>}
        </>}
        {action==='suspend' && <><p>الإيقاف المقصود هو ترخيص استخدام منصة KOOMA، مو قطع الإنترنت عن مشتركي الشركة بشكل مباشر.</p><label className="kooma-access-field">سبب الإيقاف<textarea rows={3} value={reason} onChange={e=>setReason(e.target.value)} placeholder="مثلاً: تأخر تسديد الترخيص"/></label></>}
        {action==='resume' && <p>سيتم رفع الإيقاف الإداري التجريبي. بالنظام الحقيقي يجب فحص صلاحية الترخيص وتاريخ انتهائه أولاً.</p>}
        {action==='reset' && <><div className="kooma-reset-ident"><UserRound size={21}/><span>مالك الشركة</span><strong>{company.owner}</strong></div><p>الـBackend الحالي يغيّر كلمة المرور مباشرة عبر reset-owner-password، وليس رابط استعادة. تحتاج هذه العملية سياسة أمان وموافقة التيم قبل تفعيلها؛ لا نعرض أو نطبع كلمات المرور المؤقتة.</p></>}
        {error&&<p role="alert" className="kooma-access-error">{error}</p>}
        <div className="demo-warning"><Info size={17}/> هذا نموذج تجريبي. لا توجد تغييرات على Backend أو كلمات مرور فعلية.</div>
      </div>
      <div className="modal-footer"><button className="btn light" type="button" onClick={onClose}>إلغاء</button><button className={`btn ${action==='suspend'?'kooma-danger-button':'blue'}`} type="button" onClick={save}><Check size={16}/>{action==='trial'?'منح التجربة التجريبية':action==='reset'?'محاكاة طلب إعادة التعيين':action==='resume'?'إعادة التفعيل التجريبية':'تأكيد الإيقاف التجريبي'}</button></div>
    </section>
  </div>;
}
