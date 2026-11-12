import {usePlanController} from '../controllers/usePlanController';

import {ArrowLeft,BadgeCheck,Building2,Check,CheckCircle2,ChevronLeft,CircleAlert,Eye,Layers3,PencilLine,Plus,RadioTower,Search,ShieldAlert,SlidersHorizontal,Sparkles,Users,Wallet,X} from 'lucide-react';
import type {PlatformPlan} from '../../../core/api/api.types';
import type {Company} from '../../../mocks/data';
import {formatIqd} from '../../../core/money';
import {Metric} from '../../../shared/ui/Metric';
import {PlatformPaymentsPage} from '../../payments/ui/PlatformPaymentsPage';
import {PlanEditor} from './PlanEditor';

import '../../../shared/theme/plans-v6.css';

export function Plans({
    canManage=false,
    onInfo,
    companies,
    serverPlans,
    serverMrr,
    accessToken,
    onRefresh
}: {
    canManage?: boolean;
    onInfo: (message: string) => void;
    companies: Company[];
    serverPlans?: PlatformPlan[];
    serverMrr?: number;
    accessToken: string;
    onRefresh: () => void;
})
 {
  const {live,screen,setScreen,editingId,setEditingId,query,setQuery,filter,setFilter,disableId,setDisableId,notice,setNotice,fieldErrors,setFieldErrors,saving,updatingId,rows,visible,activePlans,attachedTenants,demoMrr,editing,disabling,openEditor,savePlan,disablePlan,confirmDisable,activatePlan}=usePlanController({canManage,onInfo,companies,serverPlans,serverMrr,accessToken,onRefresh});
  if(screen==='editor')return (
    <div className="kooma-plans-v6">
      <PlanEditor
        key={editingId ?? 'new'}
        initial={editing}
        existingIds={rows.map(p=>p.id)}
        onSave={savePlan}
        onCancel={()=>{if(!saving){setScreen('catalog');setEditingId(null);setNotice(null);}}}
        isLive={live}
        saving={saving}
        fieldErrors={fieldErrors}
        serverError={notice?.kind==='error'?notice.message:''}
        onChange={()=>{setNotice(null);setFieldErrors({});}}
      />
    </div>
  );

  return <div className="kooma-plans-v6">
    <section className="kooma-plans-hero">
      <div className="kooma-plans-hero-copy"><span className="kooma-eyebrow"><Sparkles size={15}/> مركز إدارة الباقات</span>
        <h1 className="kooma-page-heading"><span className="kooma-heading-icon" aria-hidden="true"><Layers3 size={25} strokeWidth={1.9}/></span><span>خطط اشتراك <em>KOOMA SaaS</em></span></h1>
        <p>كل باقات المنصة بمكان واحد. تحكّمي بالتسعير والحدود وحالات التفعيل، مع عرض واضح لكل خطة.</p>
        <div className="kooma-hero-meta"><span><BadgeCheck size={15}/> الأسعار بالدينار العراقي</span><span><Layers3 size={15}/> مطابق لحقول Backend Platform</span></div>
      </div>
      <div className="kooma-plans-hero-action">{canManage&&<button type="button" className="kooma-add-plan"
disabled={saving || updatingId!==null} onClick={()=>openEditor()}><Plus size={19}/> إضافة باقة جديدة <ChevronLeft size={17}/></button>}<small>{live?'ربط مباشر بـ Platform API':'معاينة محلية · بدون API'}</small></div>
      <div className="kooma-hero-decoration v82-plans-type" aria-hidden="true"><span>KOOMA</span><small>SAAS / CATALOG</small></div>
    </section>

    <div className="kooma-plans-summary">
      <Metric label="الباقات في الكتالوج" value={String(rows.length)} icon={Layers3} foot={live?'إجمالي الباقات من الخادم':'إجمالي الباقات المسجلة في المعاينة'} chip={live?"API":"Demo"}/>
      <Metric label="باقات فعّالة" value={String(activePlans)} icon={CheckCircle2} tone="green" foot="متاحة للاشتراكات الجديدة" chip={live?"API":"فعّالة"}/>
      <Metric label="الشركات المرتبطة" value={String(attachedTenants)} icon={Building2} foot={live?'عدد الشركات بحسب الخادم':'من بيانات عرض الشركات المحلية'} chip={live?"API":"Demo"}/>
      <Metric label={live?'الإيراد الشهري التقديري':'إيراد العينة الشهري'} value={live?(serverMrr===undefined?'—':formatIqd(serverMrr)):formatIqd(demoMrr)} icon={Wallet} foot={live?"اشتراكات مدفوعة فعالة وغير منتهية لشركات فعالة إدارياً؛ ليس تحصيلاً فعلياً":"تقديري، لا يمثل فواتير حقيقية"} chip={live?(serverMrr===undefined?"غير متاح":"API"):"تقديري"}/>
    </div>

    <section className="kooma-catalog-panel">
      <div className="kooma-catalog-title"><div><span className="kooma-eyebrow"><span className="kooma-green-dot"/> كتالوج المنصة</span><h2>الباقات المتاحة للإدارة</h2><p>{live?'إدارة الباقات مباشرة من قاعدة بيانات المنصة: إضافة، تعديل، تفعيل وتعطيل.':'عرض الخطط وتعديلها وإضافة خطط جديدة بنفس الحقول الرسمية.'}</p></div><span className="kooma-count-pill">{visible.length} من {rows.length} باقة</span></div>
      <div className="kooma-catalog-toolbar">
        <label className="kooma-catalog-search"><Search size={19}/><input aria-label="البحث عن باقة" value={query} onChange={e=>setQuery(e.target.value)} placeholder="ابحثي باسم الباقة أو المعرّف..."/></label>
        <div className="kooma-filter-wrap"><SlidersHorizontal size={17}/><div className="kooma-plan-filters" role="group" aria-label="تصفية الباقات">
          {([{id:'all',label:'كل الباقات'},{id:'active',label:'الفعّالة'},{id:'inactive',label:'غير الفعّالة'}] as const).map(item=><button type="button" key={item.id} onClick={()=>setFilter(item.id)} className={filter===item.id?'active':''} aria-pressed={filter===item.id}>{item.label}</button>)}
        </div></div>
      </div>
      <div className="kooma-catalog-grid">
        {visible.map((plan,index)=><article className={`kooma-catalog-card ${plan.id==='pro'?'featured':''} ${!plan.active?'inactive':''}`} key={plan.id}>
          <div className="kooma-plan-card-header"><div className="kooma-plan-brand"><div className="kooma-plan-icon"><Layers3 size={22}/></div><div><span className="kooma-plan-index">PLAN {String(index+1).padStart(2,'0')}</span><h3>{plan.name}</h3></div></div><span className={`kooma-plan-status ${plan.active?'active':'disabled'}`}>{plan.active?'فعّالة':'غير فعّالة'}</span></div>
          <p className="kooma-catalog-description">{plan.description || 'باقة من خطط KOOMA لإدارة خدمات الإنترنت.'}</p>
          <div className="kooma-catalog-price"><strong>{formatIqd(plan.monthly_price)}</strong><span> / شهر</span></div>
          <div className="kooma-plan-divider"/>
          <div className="kooma-catalog-limits">
            <div><span className="kooma-mini-icon"><Users size={17}/></span><span>سعة المشتركين</span><strong>{plan.subscriber_limit.toLocaleString('en-US')}</strong></div>
            <div><span className="kooma-mini-icon"><RadioTower size={17}/></span><span>الأبراج المسموحة</span><strong>{plan.tower_limit.toLocaleString('en-US')}</strong></div>
            <div><span className="kooma-mini-icon"><Building2 size={17}/></span><span>الشركات المرتبطة</span><strong>{plan.tenants_count}</strong></div>
          </div>
          {canManage&&<div className="kooma-plan-card-actions"><button type="button" className="kooma-plan-edit" disabled={saving || updatingId!==null} onClick={()=>openEditor(plan.id)}><PencilLine size={16}/> تعديل تفاصيل الباقة <ArrowLeft size={16}/></button>
            {plan.active ? <button type="button" className="kooma-plan-icon-action" title="تعطيل الباقة" aria-label={`تعطيل ${plan.name}`} disabled={saving || updatingId!==null} onClick={()=>disablePlan(plan)}><ShieldAlert size={18}/></button>
              : <button type="button" className="kooma-plan-icon-action activate" title="إعادة التفعيل" aria-label={`تفعيل ${plan.name}`} disabled={saving || updatingId!==null} onClick={()=>void activatePlan(plan)}><CheckCircle2 size={18}/></button>}
          </div>}
          <div className="kooma-plan-meta"><span dir="ltr">{plan.id}</span><span>ترتيب العرض: {plan.sort_order}</span></div>
        </article>)}
      </div>
      {visible.length===0&&<div className="kooma-plan-empty"><Eye size={34}/><h3>ماكو باقات تطابق الفلاتر</h3><p>غيّري كلمات البحث أو اعرضي كل الحالات.</p><button type="button" className="btn light" onClick={()=>{setQuery('');setFilter('all');}}>إعادة ضبط البحث</button></div>}
      <div className="kooma-catalog-footer"><CircleAlert size={17}/><p>{live?'بيانات الباقات والتعديلات متصلة بـ Platform API. يخضع الحفظ لصلاحيات الأدمن وقيود الخادم.':'نسخة الواجهات التجريبية: الإضافة والتعديل والتفعيل محفوظة داخل جلسة المتصفح فقط.'}</p></div>
    </section>
    <div className="kooma-plans-payment-section"><div className="kooma-subsection-heading"><Wallet size={20}/><div><h2>مدفوعات ترخيص KOOMA</h2><p>سجل عرض مستقل عن الدفعات الحقيقية لحين توافر API الفوترة المركزية.</p></div></div><PlatformPaymentsPage onInfo={onInfo} compact/></div>

    {disableId&&disabling&&<div className="modal-backdrop" dir="rtl" onMouseDown={e=>{if(e.target===e.currentTarget && updatingId===null)setDisableId(null);}}>
      <section className="modal compact-modal kooma-disable-dialog" role="alertdialog" aria-modal="true" aria-labelledby="kooma-disable-title">
        <div className="modal-header"><div><h2 id="kooma-disable-title">تعطيل الباقة؟</h2><p>{disabling.name} · {disabling.id}</p></div>
          <button type="button" className="icon-btn" aria-label="إغلاق" disabled={updatingId!==null} onClick={()=>setDisableId(null)}><X size={20}/></button></div>
        <div className="modal-body"><div className="kooma-disable-warning"><ShieldAlert size={23}/><div><strong>راح تتوقف الباقة عن الاشتراكات الجديدة</strong>
          <p>{live?'التعطيل على الخادم من نوع Soft Disable: تبقى الباقة والسجلات محفوظة. لا يمكن تعطيل باقة عليها اشتراكات فعّالة أو تجريبية.':'هذا تعطيل تجريبي داخل جلسة المتصفح فقط.'}</p></div></div></div>
        <div className="modal-footer"><button type="button" className="btn light" disabled={updatingId!==null} onClick={()=>setDisableId(null)}>إلغاء</button>
          <button type="button" className="btn kooma-danger-button" disabled={updatingId!==null} onClick={()=>void confirmDisable()}>{updatingId===disableId?'جارٍ التعطيل...':live?'تأكيد تعطيل الباقة':'تأكيد التعطيل التجريبي'}</button></div>
      </section>
    </div>}
    {notice&&<div className="kooma-plan-toast" role={notice.kind==='error'?'alert':'status'}>
      {notice.kind==='error'?<CircleAlert size={18}/>:<Check size={18}/>}
      <p>{notice.message}</p><button type="button" aria-label="إغلاق التنبيه" onClick={()=>setNotice(null)}><X size={16}/></button>
    </div>}

  </div>;
}
