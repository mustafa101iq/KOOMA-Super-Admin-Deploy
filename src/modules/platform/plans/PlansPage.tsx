import {useEffect, useMemo, useState} from 'react';
import {
  ArrowLeft, BadgeCheck, Building2, Check, CheckCircle2, ChevronLeft, CircleAlert,
  Eye, Layers3, PencilLine, Plus, RadioTower, Search, ShieldAlert,
  SlidersHorizontal, Sparkles, Users, Wallet, X,
} from 'lucide-react';
import type {PlatformPlan} from '../../../core/api/platform.types';
import type {Company} from '../../../mocks/data';
import {formatIqd} from '../../../core/money';
import {Metric} from '../../../shared/ui/Metric';
import {PlatformPaymentsPage} from '../operations/PlatformPaymentsPage';
import {PlanEditor,type PlanDraft} from './PlanEditor';
import {activeCompanyCount, activePaidCompanyCount, loadCatalog} from './planCatalog';
import {catalogKey} from '../../../core/catalogRuntime';
import '../../../shared/theme/plans-v6.css';

type Filter = 'all'|'active'|'inactive';

export function Plans({onInfo,companies}:{onInfo:(message:string)=>void;companies:Company[]}) {
  const [plans,setPlans] = useState<PlatformPlan[]>(loadCatalog);
  const [screen,setScreen] = useState<'catalog'|'editor'>('catalog');
  const [editingId,setEditingId] = useState<string|null>(null);
  const [query,setQuery] = useState('');
  const [filter,setFilter] = useState<Filter>('all');
  const [disableId,setDisableId] = useState<string|null>(null);
  const [toast,setToast] = useState('');

  useEffect(() => {
    try { sessionStorage.setItem(catalogKey,JSON.stringify(plans)); } catch { /* private mode */ }
  },[plans]);
  useEffect(()=>{ if(!toast)return;const timeout=window.setTimeout(()=>setToast(''),5500);return()=>window.clearTimeout(timeout);},[toast]);

  const rows=useMemo(()=>plans.map(p=>({...p,tenants_count:activeCompanyCount(companies,p.id)}))
    .sort((a,b)=>a.sort_order-b.sort_order || a.id.localeCompare(b.id)),[plans,companies]);
  const visible=useMemo(()=>rows.filter(p=>
    (filter==='all'||p.active===(filter==='active')) &&
    `${p.name} ${p.id} ${p.description??''}`.toLowerCase().includes(query.trim().toLowerCase())
  ),[rows,filter,query]);
  const activePlans=rows.filter(p=>p.active).length;
  const attachedTenants=rows.reduce((acc,p)=>acc+p.tenants_count,0);
  const demoMrr=rows.reduce((acc,p)=>acc+(p.active?activePaidCompanyCount(companies,p.id)*p.monthly_price:0),0);
  const editing=rows.find(x=>x.id===editingId);
  const disabling=rows.find(x=>x.id===disableId);

  function openEditor(id:string|null=null){setEditingId(id);setScreen('editor');setToast('');}
  function savePlan(draft:PlanDraft){
    if (editingId && !draft.active && activeCompanyCount(companies,editingId)>0) {
      setToast('لا يمكن تعطيل باقة مرتبطة بشركات نشطة. اتركيها فعّالة أو غيّري ارتباط الشركات أولاً.');
      return;
    }
    if (editingId) {
      setPlans(prev=>prev.map(plan=>plan.id===editingId?{...plan,...draft}:plan));
      setToast('تم تحديث بيانات الباقة داخل المعاينة فقط، بدون طلب API.');
    } else {
      setPlans(prev=>[...prev,{...draft,tenants_count:0}]);
      setToast('تمت إضافة الباقة التجريبية. راح يظهر زر إضافة الباقة الحقيقي بعد ربط POST /plans.');
    }
    setEditingId(null);setScreen('catalog');
  }
  function disablePlan(plan:PlatformPlan){
    if(activeCompanyCount(companies,plan.id)>0){
      setToast('ما نكدر نعطّل باقة مرتبطة بشركات نشطة أو تجريبية؛ نفس قيد الـBackend (409).');
      return;
    }
    setDisableId(plan.id);
  }
  function confirmDisable(){
    if (!disableId)return;
    setPlans(prev=>prev.map(p=>p.id===disableId?{...p,active:false}:p));
    setDisableId(null);
    setToast('تم تعطيل الباقة في المعاينة فقط (Soft Disable)، بدون حذف أو اتصال بالخادم.');
  }
  function activatePlan(plan:PlatformPlan){
    setPlans(prev=>prev.map(p=>p.id===plan.id?{...p,active:true}:p));
    setToast('تمت إعادة تفعيل الباقة في الواجهة فقط؛ الربط الحقيقي يستخدم PATCH /plans/{id}.');
  }

  if(screen==='editor')return <PlanEditor key={editingId ?? 'new'} initial={editing} existingIds={rows.map(p=>p.id)} onSave={savePlan} onCancel={()=>{setScreen('catalog');setEditingId(null);}}/>;

  return <div className="kooma-plans-v6">
    <section className="kooma-plans-hero">
      <div className="kooma-plans-hero-copy"><span className="kooma-eyebrow"><Sparkles size={15}/> مركز إدارة الباقات</span>
        <h1 className="kooma-page-heading"><span className="kooma-heading-icon" aria-hidden="true"><Layers3 size={25} strokeWidth={1.9}/></span><span>خطط اشتراك <em>KOOMA SaaS</em></span></h1>
        <p>كل باقات المنصة بمكان واحد. تحكّمي بالتسعير والحدود وحالات التفعيل، مع عرض واضح لكل خطة.</p>
        <div className="kooma-hero-meta"><span><BadgeCheck size={15}/> الأسعار بالدينار العراقي</span><span><Layers3 size={15}/> مطابق لحقول Backend Platform</span></div>
      </div>
      <div className="kooma-plans-hero-action"><button type="button" className="kooma-add-plan" onClick={()=>openEditor()}><Plus size={19}/> إضافة باقة جديدة <ChevronLeft size={17}/></button><small>POST /api/v1/platform/plans · Demo</small></div>
      <div className="kooma-hero-decoration v82-plans-type" aria-hidden="true"><span>KOOMA</span><small>SAAS / CATALOG</small></div>
    </section>

    <div className="kooma-plans-summary">
      <Metric label="الباقات في الكتالوج" value={String(rows.length)} icon={Layers3} foot="إجمالي الباقات المسجلة في المعاينة" chip="Demo"/>
      <Metric label="باقات فعّالة" value={String(activePlans)} icon={CheckCircle2} tone="green" foot="متاحة للاشتراكات الجديدة" chip="فعّالة"/>
      <Metric label="الشركات المرتبطة" value={String(attachedTenants)} icon={Building2} foot="من بيانات عرض الشركات المحلية" chip="Demo"/>
      <Metric label="إيراد العينة الشهري" value={formatIqd(demoMrr)} icon={Wallet} foot="تقديري، لا يمثل فواتير حقيقية" chip="تقديري"/>
    </div>

    <section className="kooma-catalog-panel">
      <div className="kooma-catalog-title"><div><span className="kooma-eyebrow"><span className="kooma-green-dot"/> كتالوج المنصة</span><h2>الباقات المتاحة للإدارة</h2><p>عرض الخطط وتعديلها وإضافة خطط جديدة بنفس الحقول الرسمية.</p></div><span className="kooma-count-pill">{visible.length} من {rows.length} باقة</span></div>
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
          <div className="kooma-plan-card-actions"><button type="button" className="kooma-plan-edit" onClick={()=>openEditor(plan.id)}><PencilLine size={16}/> تعديل تفاصيل الباقة <ArrowLeft size={16}/></button>
            {plan.active ? <button type="button" className="kooma-plan-icon-action" title="تعطيل الباقة" aria-label={`تعطيل ${plan.name}`} onClick={()=>disablePlan(plan)}><ShieldAlert size={18}/></button>
              : <button type="button" className="kooma-plan-icon-action activate" title="إعادة التفعيل" aria-label={`تفعيل ${plan.name}`} onClick={()=>activatePlan(plan)}><CheckCircle2 size={18}/></button>}
          </div>
          <div className="kooma-plan-meta"><span dir="ltr">{plan.id}</span><span>ترتيب العرض: {plan.sort_order}</span></div>
        </article>)}
      </div>
      {visible.length===0&&<div className="kooma-plan-empty"><Eye size={34}/><h3>ماكو باقات تطابق الفلاتر</h3><p>غيّري كلمات البحث أو اعرضي كل الحالات.</p><button type="button" className="btn light" onClick={()=>{setQuery('');setFilter('all');}}>إعادة ضبط البحث</button></div>}
      <div className="kooma-catalog-footer"><CircleAlert size={17}/><p>نسخة الواجهات التجريبية: الإضافة والتعديل والتفعيل محفوظة داخل جلسة المتصفح فقط. البيانات الحقيقية تأتي لاحقاً من GET /api/v1/platform/plans.</p></div>
    </section>
    <div className="kooma-plans-payment-section"><div className="kooma-subsection-heading"><Wallet size={20}/><div><h2>مدفوعات ترخيص KOOMA</h2><p>سجل عرض مستقل عن الدفعات الحقيقية لحين توافر API الفوترة المركزية.</p></div></div><PlatformPaymentsPage onInfo={onInfo} compact/></div>

    {disableId&&disabling&&<div className="modal-backdrop" dir="rtl" onMouseDown={e=>{if(e.target===e.currentTarget)setDisableId(null);}}><section className="modal compact-modal kooma-disable-dialog" role="alertdialog" aria-modal="true" aria-labelledby="kooma-disable-title"><div className="modal-header"><div><h2 id="kooma-disable-title">تعطيل الباقة؟</h2><p>{disabling.name} · {disabling.id}</p></div><button type="button" className="icon-btn" aria-label="إغلاق" onClick={()=>setDisableId(null)}><X size={20}/></button></div><div className="modal-body"><div className="kooma-disable-warning"><ShieldAlert size={23}/><div><strong>راح تختفي الباقة من الخيارات الجديدة</strong><p>تظل الباقة محفوظة بالسجلات. ماكو حذف نهائي. النظام الحقيقي يمنع التعطيل إذا عليها شركات نشطة أو تجريبية.</p></div></div></div><div className="modal-footer"><button type="button" className="btn light" onClick={()=>setDisableId(null)}>إلغاء</button><button type="button" className="btn kooma-danger-button" onClick={confirmDisable}>تأكيد التعطيل التجريبي</button></div></section></div>}
    {toast&&<div className="kooma-plan-toast" role="status"><Check size={18}/><p>{toast}</p><button type="button" aria-label="إغلاق التنبيه" onClick={()=>setToast('')}><X size={16}/></button></div>}
  </div>;
}
