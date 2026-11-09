import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowRight, BadgeCheck, Check, ChevronLeft, CircleAlert, Hash, Info, Layers3,
  RadioTower, ShieldCheck, Sparkles, Users, Wallet,
} from 'lucide-react';
import type { PlatformPlan } from '../../../core/api/platform.types';
import { formatIqd } from '../../../core/money';

export type PlanDraft = Omit<PlatformPlan, 'tenants_count'>;
type Props = {
  initial?: PlatformPlan;
  existingIds: string[];
  onSave: (plan: PlanDraft) => void | Promise<void>;
  onCancel: () => void;
  isLive?: boolean;
  saving?: boolean;
  serverError?: string;
  fieldErrors?:Record<string,string[]>;
  onChange?: () => void;
};
const newDraft = (nextOrder: number): PlanDraft => ({
  id: '', name: '', monthly_price: 0, subscriber_limit: 0, tower_limit: 0,
  description: '', active: true, sort_order: nextOrder,
});

export function PlanEditor({
  initial, existingIds, onSave, onCancel,
  isLive = false, saving = false, serverError = '', fieldErrors={}, onChange,
}: Props) {
  const [draft, setDraft] = useState<PlanDraft>(() => initial ? {
    id: initial.id, name: initial.name, description: initial.description,
    monthly_price: initial.monthly_price, subscriber_limit: initial.subscriber_limit,
    tower_limit: initial.tower_limit, active: initial.active, sort_order: initial.sort_order,
  } : newDraft(existingIds.length + 1));
  const [error, setError] = useState('');
  const [showTips, setShowTips] = useState(true);
  const isEdit = Boolean(initial);
  const update = <K extends keyof PlanDraft>(name: K, value: PlanDraft[K]) => {
    setDraft(prev => ({ ...prev, [name]: value }));
    setError('');
    onChange?.();
  };
  useEffect(() => { window.scrollTo({top: 0, behavior: 'smooth'}); }, []);

  function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving) return;
    const id = draft.id.trim().toLowerCase();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || id.length > 20) {
      setError('معرّف الباقة يجب أن يكون إنكليزي صغيراً، بلا مسافات، وبحد أقصى 20 حرفاً.');return;
    }
    if (!draft.name.trim() || draft.name.trim().length > 80) {
      setError('أدخلي اسماً واضحاً للباقة (حتى 80 حرفاً).');return;
    }
    if (!isEdit && existingIds.includes(id)) {
      setError('معرّف الباقة مستخدم بالفعل. اختاري معرّفاً مختلفاً.');return;
    }
    const numeric = [draft.monthly_price, draft.subscriber_limit, draft.tower_limit];
    if (numeric.some(x => !Number.isSafeInteger(x) || x <= 0 || x > 2147483647)) {
      setError('السعر وحدود المشتركين والأبراج يجب أن تكون أعداداً صحيحة موجبة.');return;
    }
    if (!Number.isSafeInteger(draft.sort_order) || draft.sort_order < 0) {
      setError('ترتيب الظهور يجب أن يكون عدداً صحيحاً غير سالب.');return;
    }
    onSave({ ...draft, id, name: draft.name.trim(), description: draft.description?.trim() || null });
  }

  return <section className="kooma-plan-editor" aria-label={isEdit ? 'تعديل باقة' : 'إضافة باقة جديدة'}>
    <div className="kooma-editor-top">
      <div className="kooma-editor-header"><button type="button" className="kooma-back-link" onClick={onCancel} disabled={saving}><ArrowRight size={17}/> العودة للباقات</button>
        <span className="kooma-eyebrow"><Sparkles size={14}/> إدارة الكتالوج</span>
        <h1 className="kooma-page-heading"><span className="kooma-heading-icon" aria-hidden="true"><Layers3 size={24} strokeWidth={1.9}/></span><span>{isEdit ? `تعديل ${initial?.name}` : 'إنشاء باقة جديدة'}</span></h1>
        <p>حددي هوية الباقة وسعرها وحدودها، وشوفي شكلها المباشر قبل الحفظ.</p>
      </div>
      <span className="kooma-mode-tag"><span className="kooma-mode-dot"/> {isLive ? 'متصل بـ Platform API' : 'معاينة محلية — بدون API'}</span>
    </div>
    <div className="kooma-editor-layout">
      <form className="kooma-editor-form" onSubmit={handleSave} aria-busy={saving} noValidate>
        <div className="kooma-edit-section">
          <div className="kooma-form-section-head"><span className="kooma-step">01</span><div><h2>تعريف الباقة</h2><p>الاسم والمعرّف والوصف المختصر</p></div><Layers3 size={21}/></div>
          <div className="kooma-fields-grid">
            <label className="kooma-form-field"><span>اسم الباقة <b>*</b></span>
              <input name="plan-name" value={draft.name} maxLength={80} onChange={e=>update('name',e.target.value)} placeholder="مثلاً: KOOMA Enterprise" autoComplete="off" required/>{fieldErrors.name?.length&&<small className="error" role="alert">{fieldErrors.name.join(" ")}</small>}
              <small>سيظهر كعنوان رئيسي في كتالوج الباقات.</small></label>
            <label className="kooma-form-field"><span>المعرّف (ID) <b>*</b></span>
              <input name="plan-id" dir="ltr" className="kooma-technical" value={draft.id} maxLength={20} disabled={isEdit} onChange={e=>update('id',e.target.value.toLowerCase().replace(/[^a-z0-9-]/g,''))} placeholder="enterprise" required/>{fieldErrors.id?.length&&<small className="error" role="alert">{fieldErrors.id.join(" ")}</small>}
              <small>{isEdit ? 'المعرّف ثابت بعد الإنشاء.' : 'حروف صغيرة وأرقام وشرطة - فقط.'}</small></label>
            <label className="kooma-form-field kooma-field-wide"><span>وصف الباقة</span>
              <textarea name="plan-description" rows={3} value={draft.description ?? ''} onChange={e=>update('description',e.target.value)} placeholder="مثلاً: خطة مناسبة للشبكات الكبيرة والموزعين متعددي الأبراج"/>
              <small>وصف اختياري يوضح لمن صُممت الباقة.</small></label>
          </div>
        </div>
        <div className="kooma-edit-section">
          <div className="kooma-form-section-head"><span className="kooma-step">02</span><div><h2>التسعير وحدود الاستخدام</h2><p>الحدود الرسمية تتبع حقول Backend Platform</p></div><Wallet size={21}/></div>
          <div className="kooma-fields-grid">
            <label className="kooma-form-field kooma-field-wide"><span>السعر الشهري (دينار عراقي) <b>*</b></span>
              <div className="kooma-amount-input"><input name="monthly-price" type="number" inputMode="numeric" min={1} step={1} value={draft.monthly_price || ''} onChange={e=>update('monthly_price',Number(e.target.value))} placeholder="مثلاً 1500000" required/><span>د.ع</span></div>
              <small>العملة المعتمدة: IQD — بدون أسعار بالدولار أو خصومات غير معرّفة.</small></label>
            <label className="kooma-form-field"><span>الحد الأقصى للمشتركين <b>*</b></span>
              <input name="subscriber-limit" type="number" inputMode="numeric" min={1} step={1} value={draft.subscriber_limit || ''} onChange={e=>update('subscriber_limit',Number(e.target.value))} placeholder="مثلاً 5000" required/></label>
            <label className="kooma-form-field"><span>الحد الأقصى للأبراج <b>*</b></span>
              <input name="tower-limit" type="number" inputMode="numeric" min={1} step={1} value={draft.tower_limit || ''} onChange={e=>update('tower_limit',Number(e.target.value))} placeholder="مثلاً 50" required/></label>
          </div>
        </div>
        <div className="kooma-edit-section">
          <div className="kooma-form-section-head"><span className="kooma-step">03</span><div><h2>النشر والترتيب</h2><p>التحكم بظهور الباقة في الكتالوج</p></div><ShieldCheck size={21}/></div>
          <div className="kooma-status-row"><div><strong>حالة الباقة</strong><small>الباقة غير الفعّالة تبقى محفوظة، لكنها غير متاحة للاشتراكات الجديدة.</small></div>
            <label className="kooma-toggle-wrap"><input type="checkbox" checked={draft.active} onChange={e=>update('active',e.target.checked)}/><span>{draft.active ? 'فعّالة' : 'غير فعّالة'}</span></label></div>
          <label className="kooma-form-field kooma-sort-field"><span>ترتيب الظهور</span><input type="number" min={0} step={1} value={draft.sort_order} onChange={e=>update('sort_order',Number(e.target.value))}/>{fieldErrors.sort_order?.length&&<small className="error" role="alert">{fieldErrors.sort_order.join(" ")}</small>}</label>
        </div>
        {error && <div role="alert" className="kooma-plan-error"><CircleAlert size={18}/>{error}</div>}
        {serverError && <div role="alert" className="kooma-plan-error"><CircleAlert size={18}/>{serverError}</div>}
        <div className="kooma-form-footer"><button type="button" className="btn light" onClick={onCancel} disabled={saving}>إلغاء</button><button type="submit" className="btn blue" disabled={saving} aria-disabled={saving}><Check size={17}/>{saving ? 'جارٍ الحفظ...' : isEdit ? (isLive ? 'حفظ التعديلات' : 'حفظ التعديلات التجريبية') : (isLive ? 'إضافة الباقة' : 'إضافة الباقة التجريبية')}<ChevronLeft size={15}/></button></div>
      </form>
      <aside className="kooma-preview-column">
        <div className="kooma-preview-sticky"><div className="kooma-preview-label"><span><BadgeCheck size={16}/> معاينة مباشرة</span><small>تتحدث أثناء الكتابة</small></div>
          <div className="kooma-live-plan" aria-label="معاينة الباقة"><div className="kooma-live-top"><div className="kooma-live-emblem"><Layers3 size={23}/></div><span className={`kooma-live-status ${draft.active?'is-active':'is-inactive'}`}>{draft.active ? 'فعّالة' : 'غير فعّالة'}</span></div>
            <p className="kooma-live-caption">KOOMA · ISP OS</p><h2>{draft.name || 'اسم الباقة الجديدة'}</h2><p className="kooma-live-description">{draft.description?.trim() || 'هنا راح يظهر وصف مختصر يوضح مزايا هذه الباقة.'}</p>
            <div className="kooma-live-price"><strong>{formatIqd(draft.monthly_price)}</strong><span>شهرياً</span></div>
            <div className="kooma-live-divider"/>
            <div className="kooma-live-capacity"><div><Users size={17}/><span>المشتركون</span><strong>{draft.subscriber_limit.toLocaleString('en-US')}</strong></div><div><RadioTower size={17}/><span>الأبراج</span><strong>{draft.tower_limit.toLocaleString('en-US')}</strong></div></div>
            <div className="kooma-live-bottom"><Hash size={14}/><span dir="ltr">{draft.id || 'plan-id'}</span><span>ترتيب {draft.sort_order}</span></div>
          </div>
          <button type="button" className="kooma-preview-tip-head" aria-expanded={showTips} onClick={()=>setShowTips(v=>!v)}><Info size={17}/> قبل الحفظ <ChevronLeft size={16}/></button>
          {showTips && <div className="kooma-preview-tips"><p><Check size={15}/>{isLive ? 'سيُحفظ التغيير على خادم KOOMA عند نجاح الطلب.' : 'عرض تجريبي، لا يُنشئ باقة في السيرفر.'}</p><p><Check size={15}/> تعديل سعر باقة موجودة لا يغيّر اشتراكات الشركات الحالية تلقائياً.</p><p><Check size={15}/>{isLive ? 'الإضافة POST /plans والتعديل PATCH /plans/{id}.' : 'الحفظ محلي في جلسة المتصفح فقط.'}</p></div>}
        </div>
      </aside>
    </div>
  </section>;
}
