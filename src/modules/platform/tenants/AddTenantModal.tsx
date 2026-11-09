import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, CircleAlert, Copy, Eye, EyeOff, X } from 'lucide-react';
import {CreationOutcomeUnknownError, PlatformApiError, validationFields} from '../../../core/api/client';
import {statusText} from '../../../shared/ui/Metric';
import type { Company, NewCompanyForm } from '../../../mocks/data';
import type { PlatformPlan, PlatformTenant } from '../../../core/api/platform.types';
import { formatIqd as money } from '../../../core/money';

export function AddCompanyModal({ onClose, onCreate, plans, existingCompanies }: {
    onClose: () => void;
    onCreate: (info: NewCompanyForm) => Promise<PlatformTenant>;
    plans: PlatformPlan[];
    existingCompanies: Company[];
}) {
    const availablePlans = useMemo(() => plans.filter(p => p.active), [plans]);
    const [form, setForm] = useState<NewCompanyForm>({ name: '', slug: '', phone: '', owner: '', ownerUsername: '', ownerPhone: '', ownerPassword: '', package: '', trialDays: 3 });
    const [error, setError] = useState('');
    const [fieldErrors,setFieldErrors]=useState<Record<string,string[]>>({});
    const [outcomeUnknown,setOutcomeUnknown]=useState(false);
    const fieldError=(key:string)=>fieldErrors[key]?.length?<small id={`error-${key}`} role="alert" className="error">{fieldErrors[key].join(' ')}</small>:null;
    const [busy, setBusy] = useState(false);
    const [created, setCreated] = useState<PlatformTenant | null>(null);
    const [revealPassword, setRevealPassword] = useState(false);
    const [copyFeedback, setCopyFeedback] = useState('');
    // Local checks cover visible companies; the backend validates all user accounts.
    const companyPhoneUsed = (value: string) => existingCompanies.some(company => company.phone === value);
    const ownerPhoneUsed = (value: string) => existingCompanies.some(company => company.ownerPhone === value || company.ownerUsername === value);
    const usernameUsed = (value: string) => existingCompanies.some(company => company.ownerUsername === value.trim() || company.ownerPhone === value.trim());
    const update = (patch: Partial<NewCompanyForm>) => {
      setForm(previous=>({...previous,...patch}));
      const keys:Record<string,string>={name:'name',slug:'slug',phone:'phone',owner:'owner.name',ownerUsername:'owner.username',ownerPhone:'owner.phone',ownerPassword:'owner.password',package:'plan_id',trialDays:'trial_days'};
      setFieldErrors(previous=>Object.fromEntries(Object.entries(previous).filter(([key])=>!Object.keys(patch).some(field=>keys[field]===key))));
    };
    useEffect(() => {
        if (availablePlans.length && !availablePlans.some(p => p.id === form.package)) {
            update({ package: availablePlans[0].id });
        }
    }, [availablePlans, form.package]);
    const save = async () => {
        if (busy || created || outcomeUnknown) return;
        setError('');setFieldErrors({});
        if ((form.name.trim().length < 2 || form.name.trim().length > 150) || form.slug.length > 80 || ! /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug)) { setError('أدخلي اسم الشركة وslug إنكليزي صحيح، مثل alnoor-net.'); return; }
        if (!/^\d{10,15}$/.test(form.phone) || !/^\d{10,15}$/.test(form.ownerPhone)) { setError('رقم الشركة ورقم المالك يجب أن يتكونا من 10 إلى 15 رقماً.'); return; }
        if (existingCompanies.some(company => company.slug === form.slug.trim())) { setError('معرّف الشركة مستخدم مسبقاً. اختاري معرّفاً مختلفاً لإكمال الإنشاء.'); return; }
        if (companyPhoneUsed(form.phone)) { setError('هاتف الشركة مستخدم مسبقاً ضمن الشركات الظاهرة. اختاري رقماً آخر.'); return; }
        if (ownerPhoneUsed(form.ownerPhone)) { setError('هاتف المالك يتعارض مع هاتف أو اسم مستخدم مالك ضمن الشركات الظاهرة. اختاري رقماً آخر.'); return; }
        if (usernameUsed(form.ownerUsername)) { setError('اسم مستخدم المالك مستخدم مسبقاً ضمن الشركات الظاهرة. اختاري اسماً مختلفاً.'); return; }
        if ((form.owner.trim().length < 2 || form.owner.trim().length > 150) || form.ownerUsername.trim().length < 3 || form.ownerUsername.trim().length > 80 || form.ownerPassword.length < 8) { setError('أدخلي اسم المالك واسم المستخدم وكلمة مرور من 8 أحرف على الأقل.'); return; }
        if (!Number.isInteger(form.trialDays) || form.trialDays < 1 || form.trialDays > 90) { setError('عدد أيام التجربة لازم يكون من 1 إلى 90.'); return; }
        if (!availablePlans.some(p => p.id === form.package)) { setError('اختاري باقة مفعّلة من الـBackend.'); return; }
        setBusy(true);
        try { const tenant = await onCreate({ ...form, name: form.name.trim(), slug: form.slug.trim(), owner: form.owner.trim(), ownerUsername: form.ownerUsername.trim() }); setCreated(tenant); }
        catch (cause) { if(cause instanceof PlatformApiError)setFieldErrors(validationFields(cause.details)); if(cause instanceof CreationOutcomeUnknownError)setOutcomeUnknown(true); setError(cause instanceof Error ? cause.message : 'فشلت إضافة الشركة.'); }
        finally { setBusy(false); }
    };
    const copyValue = async (value: string, what: string) => {
        try { await navigator.clipboard.writeText(value); setCopyFeedback(`تم نسخ ${what}.`); }
        catch { setCopyFeedback(`تعذّر النسخ التلقائي لـ${what}. انسخيها يدوياً.`); }
    };
    if (created) {
        const owner = created.owner;
        const differentFields = [
            {label: 'اسم الشركة', entered: form.name.trim(), saved: created.name},
            {label: 'معرّف الشركة', entered: form.slug.trim(), saved: created.slug},
            {label: 'رقم الشركة', entered: form.phone, saved: created.phone},
            {label: 'اسم المالك', entered: form.owner.trim(), saved: owner?.name ?? 'غير متوفر'},
            {label: 'اسم مستخدم المالك', entered: form.ownerUsername.trim(), saved: owner?.username ?? 'غير متوفر'},
            {label: 'رقم المالك', entered: form.ownerPhone, saved: owner?.phone ?? 'غير متوفر'},
        ].filter(field => field.entered !== field.saved);
        const credentialsMismatch = differentFields.length > 0;
        return <div className="modal-backdrop" dir="rtl"><section className="modal" role="dialog" aria-modal="true" aria-labelledby="created-company-title">
            <div className="modal-header"><div><h2 id="created-company-title"><CheckCircle2 size={21} /> تم إنشاء الشركة في السيرفر</h2><p>انحفظت الشركة وحساب مالكها على الـBackend؛ هسة نكدر نختبر الدخول بتطبيق صاحب الشبكة.</p></div></div>
            <div className="modal-body kooma-created-company">
                <div className="kooma-created-company-grid">
                    <label>اسم الشركة<strong>{created.name}</strong></label>
                    <label>معرّف الشبكة (إذا يطلبه التطبيق)<strong dir="ltr">{created.slug}</strong></label>
                    <label>اسم مستخدم المالك<strong dir="ltr">{owner?.username ?? 'لم يرجع من السيرفر'}</strong></label>
                    <label>هاتف المالك<strong dir="ltr">{owner?.phone ?? 'لم يرجع من السيرفر'}</strong></label>
                    <label>حالة الاشتراك<strong>{statusText[created.subscription_status]}</strong></label>
                    <label>انتهاء الاشتراك<strong dir="ltr">{created.ends_at}</strong></label>
                </div>
                <label className="kooma-password-once">كلمة المرور اللي حددتيها للمالك
                    <span className="kooma-password-inline"><input readOnly dir="ltr" type={revealPassword ? 'text' : 'password'} value={form.ownerPassword} aria-label="كلمة مرور المالك تظهر مرة واحدة" />
                        <button type="button" className="btn light" aria-label={revealPassword ? 'إخفاء كلمة المرور' : 'عرض كلمة المرور'} onClick={() => setRevealPassword(v => !v)}>{revealPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button>
                        <button type="button" className="btn light" onClick={() => { void copyValue(form.ownerPassword, 'كلمة المرور'); }}><Copy size={16} /> نسخ</button>
                    </span>
                </label>
                <div className="kooma-created-company-actions"><button type="button" className="btn light" onClick={() => { void copyValue(`الشبكة: ${created.name}\nمعرّف الشبكة: ${created.slug}\nاسم المستخدم: ${owner?.username ?? ''}\nرقم الهاتف: ${owner?.phone ?? ''}`, 'معلومات الحساب بدون كلمة المرور'); }}><Copy size={16} /> نسخ بيانات المالك</button></div>
                {copyFeedback && <p role="status">{copyFeedback}</p>}
                {credentialsMismatch && <div role="alert" className="error" style={{display:'grid', gap:8}}>
                    <strong><CircleAlert size={16}/> إنشاء الشركة نجح، لكن السيرفر غيّر {differentFields.length} من البيانات. راجعي القيم المحفوظة قبل تسليم الحساب.</strong>
                    <div style={{display:'grid',gap:8}}>
                        {differentFields.map(field => <div key={field.label} style={{border:'1px solid currentColor',borderRadius:8,padding:10}}>
                            <strong>{field.label}</strong>
                            <div>المدخل: <span dir="auto">{field.entered}</span></div>
                            <div>المحفوظ على السيرفر: <span dir="auto">{field.saved}</span></div>
                        </div>)}
                    </div>
                    <span>هذا التغيير يحدث على الـBackend الخارجي، وليس من الموقع. لا تعيدي إنشاء نفس الشركة. يجب نشر تصحيح الـBackend حتى يُرفض التعارض بدل تغيير البيانات تلقائياً.</span>
                </div>}
                <p className="demo-warning"><CircleAlert size={17}/> اختبري تسجيل دخول المالك بالتطبيق عبر <b>اسم المستخدم أو رقم الهاتف + كلمة المرور</b>. إذا يطلب التطبيق معرّف الشبكة استخدمي الـslug الظاهر أعلاه. إغلاق النافذة يخفي كلمة المرور نهائياً من الواجهة.</p>
            </div>
            <div className="modal-footer"><button type="button" className="btn blue" onClick={onClose}>تم، عرض الشركات</button></div>
        </section></div>;
    }
    return <div className="modal-backdrop" dir="rtl" onMouseDown={e => { if (!busy && e.target === e.currentTarget) onClose(); }}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-header"><div><h2 id="modal-title">إضافة شركة جديدة</h2><p>الإضافة تتم مباشرة إلى قاعدة بيانات KOOMA عبر Platform API</p></div><button type="button" className="icon-btn" disabled={busy} aria-label="إغلاق" onClick={onClose}><X /></button></div><div className="modal-body">
        <h3>1. معلومات الشبكة</h3><div className="form-grid"><label>اسم الشبكة<input disabled={busy} value={form.name} placeholder="مثال: شبكة النور" onChange={e => update({ name: e.target.value })}  aria-invalid={!!fieldErrors["name"]} aria-describedby={fieldErrors["name"]?"error-name":undefined}/>{fieldError("name")}</label><label>المعرّف (slug)<input disabled={busy} dir="ltr" maxLength={80} value={form.slug} placeholder="alnoor-net" onChange={e => update({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })}  aria-invalid={!!fieldErrors["slug"]} aria-describedby={fieldErrors["slug"]?"error-slug":undefined}/>{fieldError("slug")}</label><label>هاتف الشبكة<input disabled={busy} dir="ltr" inputMode="numeric" maxLength={15} value={form.phone} placeholder="07701234567" onChange={e => update({ phone: e.target.value.replace(/\D/g, '') })}  aria-invalid={!!fieldErrors["phone"]} aria-describedby={fieldErrors["phone"]?"error-phone":undefined}/>{fieldError("phone")}</label></div>
        <p className="demo-warning"><CircleAlert size={17}/> يمكن استخدام نفس الرقم للشركة ومالكها. يجب ألا يتكرر رقم الشركة بين شركتين، وألا تتعارض بيانات دخول المالك مع حساب آخر؛ يتحقق الـBackend من جميع الحسابات.</p>
        <h3>2. حساب المالك</h3><div className="form-grid"><label>اسم المالك<input disabled={busy} value={form.owner} onChange={e => update({ owner: e.target.value })}  aria-invalid={!!fieldErrors["owner.name"]} aria-describedby={fieldErrors["owner.name"]?"error-owner.name":undefined}/>{fieldError("owner.name")}</label><label>اسم المستخدم<input disabled={busy} dir="ltr" maxLength={80} value={form.ownerUsername} onChange={e => update({ ownerUsername: e.target.value })}  aria-invalid={!!fieldErrors["owner.username"]} aria-describedby={fieldErrors["owner.username"]?"error-owner.username":undefined}/>{fieldError("owner.username")}</label><label>هاتف المالك<input disabled={busy} dir="ltr" inputMode="numeric" maxLength={15} value={form.ownerPhone} placeholder="07701234567" onChange={e => update({ ownerPhone: e.target.value.replace(/\D/g, '') })}  aria-invalid={!!fieldErrors["owner.phone"]} aria-describedby={fieldErrors["owner.phone"]?"error-owner.phone":undefined}/>{fieldError("owner.phone")}</label><label>كلمة المرور الأولية<input disabled={busy} type="password" autoComplete="new-password" value={form.ownerPassword} onChange={e => update({ ownerPassword: e.target.value })}  aria-invalid={!!fieldErrors["owner.password"]} aria-describedby={fieldErrors["owner.password"]?"error-owner.password":undefined}/>{fieldError("owner.password")}</label><label>عدد أيام التجربة<input disabled={busy} type="number" min={1} max={90} value={form.trialDays} onChange={e => update({ trialDays: Number(e.target.value) })}  aria-invalid={!!fieldErrors["trial_days"]} aria-describedby={fieldErrors["trial_days"]?"error-trial_days":undefined}/>{fieldError("trial_days")}</label></div>
        <h3>3. باقة المنصة</h3>{fieldError("plan_id")}{fieldError("owner")}<div className="modal-plans">{availablePlans.map(p => <label key={p.id} className={form.package === p.id ? 'selected' : ''}><input disabled={busy} type="radio" name="plan" value={p.id} checked={form.package === p.id} onChange={() => update({ package: p.id })} /><span>{p.name}</span><small>{money(p.monthly_price)} / شهر</small></label>)}</div>
        {availablePlans.length === 0 && <p role="alert" className="error">ماكو باقات مفعّلة من السيرفر حالياً، لذلك الإضافة متوقفة.</p>}
        {error && <p role="alert" className="error"><CircleAlert size={15} />{error}</p>}
        <div className="demo-warning"><CircleAlert size={17} /> هذا إجراء حقيقي، سينشئ الشركة وحساب مالكها. احتفظي بكلمة المرور بطريقة آمنة، ولا تخزّنيها بالمتصفح.</div>
    </div><div className="modal-footer"><button type="button" disabled={busy} className="btn light" onClick={onClose}>إلغاء</button><button type="button" disabled={busy || outcomeUnknown || availablePlans.length === 0} className="btn blue" onClick={() => { void save(); }}><CheckCircle2 size={16} />{busy ? 'جارٍ إنشاء الشركة...' : 'تأكيد إنشاء الشركة'}</button></div></section></div>;
}
