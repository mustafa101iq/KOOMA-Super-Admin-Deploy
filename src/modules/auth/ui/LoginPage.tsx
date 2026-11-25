import {Eye, EyeOff, LockKeyhole, UserRound, ArrowLeft, Info} from 'lucide-react';
import {useLoginController} from '../controllers/useLoginController';
import {normalizeLoginIdentifier} from '../../../shared/format/format';
import '../../../shared/theme/login-screen.css';

/** Authenticates against the Platform API. Never provides a Demo bypass. */
export function LoginPage({ onLogin, message }: {
  onLogin: (identifier: string, password: string, remember: boolean) => Promise<void>;
  message?: string;
}) {
  const {
    identifier, setIdentifier,
    password, setPassword,
    showPassword, setShowPassword,
    remember, setRemember,
    busy, error, handleLogin,
  } = useLoginController(onLogin);

  return (
    <main className="kooma-auth-gate" dir="rtl">
      <div className="auth-gate-stage" aria-hidden="true">
        <div className="auth-gate-aurora auth-gate-aurora-a" />
        <div className="auth-gate-aurora auth-gate-aurora-b" />
        <div className="auth-gate-mesh" />
        <div className="auth-gate-beam" />
        <svg className="auth-gate-constellation" viewBox="0 0 800 900" fill="none">
          <path d="M80 160 L210 240 L160 390 L320 340 L410 210 L520 280 L610 170 L720 250" stroke="currentColor" strokeWidth="1.2" />
          <path d="M140 620 L260 540 L380 650 L500 560 L620 680 L700 590" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="80" cy="160" r="3.5" fill="currentColor" />
          <circle cx="210" cy="240" r="2.5" fill="currentColor" />
          <circle cx="160" cy="390" r="3" fill="currentColor" />
          <circle cx="320" cy="340" r="2.5" fill="currentColor" />
          <circle cx="410" cy="210" r="4" fill="currentColor" />
          <circle cx="520" cy="280" r="2.5" fill="currentColor" />
          <circle cx="610" cy="170" r="3" fill="currentColor" />
          <circle cx="720" cy="250" r="2.5" fill="currentColor" />
          <circle cx="140" cy="620" r="3" fill="currentColor" />
          <circle cx="260" cy="540" r="2.5" fill="currentColor" />
          <circle cx="380" cy="650" r="3.5" fill="currentColor" />
          <circle cx="500" cy="560" r="2.5" fill="currentColor" />
          <circle cx="620" cy="680" r="3" fill="currentColor" />
          <circle cx="700" cy="590" r="2.5" fill="currentColor" />
        </svg>
      </div>

      <div className="auth-gate-shell">
        <header className="auth-gate-intro">
          <p className="auth-gate-wordmark">KOOMA</p>
          <h1 className="auth-gate-title">لوحة الإدارة المركزية</h1>
          <p className="auth-gate-lead">إدارة شركات الإنترنت والتراخيص من نقطة تشغيل واحدة.</p>
        </header>

        <section className="auth-gate-board" aria-labelledby="login-heading">
          <div className="auth-gate-board-head">
            <h2 id="login-heading">تسجيل الدخول</h2>
            <p>حساب مدير المنصة المخوّل فقط.</p>
          </div>

          <form className="auth-gate-form" onSubmit={handleLogin} noValidate>
            <label className="auth-gate-field">
              <span>اسم المستخدم أو رقم الهاتف</span>
              <span className="auth-gate-control">
                <UserRound size={18} className="auth-gate-field-icon" aria-hidden="true" />
                <input
                  autoComplete="username"
                  value={identifier}
                  onChange={e => setIdentifier(normalizeLoginIdentifier(e.target.value))}
                  placeholder="أدخل المعرّف"
                  dir="rtl"
                  required
                  disabled={busy}
                />
              </span>
            </label>

            <label className="auth-gate-field">
              <span>كلمة المرور</span>
              <span className="auth-gate-control">
                <LockKeyhole size={18} className="auth-gate-field-icon" aria-hidden="true" />
                <input
                  className="auth-gate-password"
                  minLength={8}
                  autoComplete="current-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  dir="rtl"
                  required
                  disabled={busy}
                />
                <button
                  type="button"
                  className="auth-gate-eye"
                  aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                  onClick={() => setShowPassword(v => !v)}
                  disabled={busy}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </span>
            </label>

            <label className="auth-gate-remember" style={{display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer'}}>
              <input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} disabled={busy} />
              <span>تذكرني على هذا الجهاز</span>
            </label>

            <button type="submit" className="auth-gate-submit" disabled={busy}>
              {busy ? (
                <>
                  <span className="auth-gate-spinner" aria-hidden="true" />
                  جارٍ التحقق...
                </>
              ) : (
                <>
                  متابعة
                  <ArrowLeft size={18} aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          {(error || message) && (
            <p className="auth-gate-alert" role="alert">
              <Info size={16} aria-hidden="true" />
              <span>{error || message}</span>
            </p>
          )}

          <p className="auth-gate-note">جلسة آمنة عبر الخادم · لا تُخزَّن بيانات الدخول محليًا</p>
        </section>
      </div>
    </main>
  );
}
