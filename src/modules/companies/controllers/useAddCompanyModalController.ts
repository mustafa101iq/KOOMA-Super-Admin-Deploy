import {useEffect,useMemo,useState} from 'react';

import {CreationOutcomeUnknownError,PlatformApiError,validationFields} from '../../../core/api/apiClient';

import type {Company} from '../models/company.response';
import type {NewCompanyForm} from '../models/company.form';
import type {PlatformPlan,PlatformTenant} from '../../../core/api/api.types';


export function useAddCompanyModalController({onCreate,plans,existingCompanies}: {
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

 return {availablePlans,form,error,fieldErrors,outcomeUnknown,busy,created,revealPassword,setRevealPassword,copyFeedback,update,save,copyValue};
}
