import {Building2, ShieldCheck, Eye, EyeOff, LockKeyhole, UserRound, LogIn, Info} from 'lucide-react';
import {useLoginController} from '../controllers/useLoginController';
import '../../../shared/theme/companyAdminAccess.css';

/** Authenticates against the Platform API. Never provides a Demo bypass. */
export function LoginPage({ onLogin, message }: {
  onLogin: (identifier: string, password: string) => Promise<void>;
  message?: string;
}) {
  const {identifier,setIdentifier,password,setPassword,showPassword,setShowPassword,busy,error,handleLogin} = useLoginController(onLogin);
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

