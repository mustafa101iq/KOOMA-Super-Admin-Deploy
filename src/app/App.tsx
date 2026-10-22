import {useEffect,useState} from 'react';
import { Bell, Building2, ChevronLeft, CircleAlert, Headphones, Layers3, LayoutDashboard, LogOut, Megaphone, Menu, Network, Plus, RadioTower, Search, Settings2, ShieldCheck, SlidersHorizontal, Sparkles, Users, Wallet, X } from 'lucide-react';
import {type Company,type Page,type NewCompanyForm,type Status,initialCompanies} from '../mocks/data';
import {toIsoLocalDate} from '../core/money';
import {loadCatalog} from '../modules/platform/plans/planCatalog';
import {Dashboard} from '../modules/platform/dashboard/Dashboard';
import {Companies,CompanyDetails} from '../modules/platform/tenants/TenantsPage';
import {AddCompanyModal} from '../modules/platform/tenants/AddTenantModal';
import {RenewModal} from '../modules/platform/tenants/RenewSubscriptionModal';
import {Plans} from '../modules/platform/plans/PlansPage';
import {SuperAdminLogin,CompanyActionDialog,type CompanyActionKind} from '../modules/platform/auth/CompanyAdminAccess';
import {FieldSubscriptionsPage} from '../modules/platform/operations/FieldSubscriptionsPage';
import {PlatformPaymentsPage} from '../modules/platform/operations/PlatformPaymentsPage';
import {SupportPage} from '../modules/platform/operations/SupportPage';
import {AnnouncementsPage} from '../modules/platform/operations/AnnouncementsPage';
import {AuditPage} from '../modules/platform/operations/AuditPage';
import {SettingsPage} from '../modules/platform/operations/SettingsPage';

type IconType = typeof LayoutDashboard;
const nav: { title: string; page: Page; icon: IconType }[] = [
  { title: 'الرئيسية', page: 'dashboard', icon: LayoutDashboard },
  { title: 'الشركات والأبراج', page: 'companies', icon: Building2 },
  { title: 'الاشتراكات الميدانية', page: 'field', icon: RadioTower },
  { title: 'باقات المنصة SaaS', page: 'plans', icon: Layers3 },
  { title: 'المدفوعات والتحصيل', page: 'payments', icon: Wallet },
  { title: 'الدعم الفني للشركات', page: 'support', icon: Headphones },
  { title: 'الإعلانات والتعميمات', page: 'announcements', icon: Megaphone },
  { title: 'سجل العمليات الأمني', page: 'audit', icon: ShieldCheck },
  { title: 'إعدادات النظام', page: 'settings', icon: Settings2 },
];

export default function App() {
  const [previewSession,setPreviewSession]=useState(false);
  const [companyAction,setCompanyAction]=useState<{id:string;kind:CompanyActionKind}|null>(null);
  const [page,setPage]=useState<Page>('dashboard');
  const [companies,setCompanies]=useState<Company[]>(initialCompanies);
  const [selectedCompany,setSelectedCompany]=useState<string|null>(null);
  const [sidebarOpen,setSidebarOpen]=useState(false);
  const [mobileMoreOpen,setMobileMoreOpen]=useState(false);
  const [mobileSearchOpen,setMobileSearchOpen]=useState(false);
  const [addOpen,setAddOpen]=useState(false);
  const [renewCompany,setRenewCompany]=useState<string|null>(null);
  const [message,setMessage]=useState('');
  const [notificationOpen,setNotificationOpen]=useState(false);
  const [search,setSearch]=useState('');
  const selectedActionCompany=companies.find(c=>c.id===companyAction?.id);
  const currentCompany=companies.find(c=>c.id===selectedCompany);
  const currentRenew=companies.find(c=>c.id===renewCompany);
  const currentNavigation = nav.find(item=>item.page===(page==='companyDetail'?'companies':page)) ?? nav[0];
  const CurrentIcon = currentNavigation.icon;
  const visit=(p:Page)=>{
    setPage(p);
    setSidebarOpen(false);
    setMobileMoreOpen(false);
    setNotificationOpen(false);
    setMobileSearchOpen(false);
    window.scrollTo({top:0,behavior:'smooth'});
  };
  // Keep background content still while the mobile navigation drawer is open.
  useEffect(()=>{
    if(!sidebarOpen && !mobileMoreOpen)return;
    const oldOverflow=document.body.style.overflow;
    document.body.style.overflow='hidden';
    return ()=>{document.body.style.overflow=oldOverflow;};
  },[sidebarOpen,mobileMoreOpen]);
  useEffect(()=>{
    const onEscape=(e:KeyboardEvent)=>{
      if(e.key==='Escape'){
        setSidebarOpen(false);
        setMobileMoreOpen(false);
        setMobileSearchOpen(false);
        setNotificationOpen(false);
      }
    };
    const onWide=()=>{if(window.innerWidth>900)setSidebarOpen(false);
      if(window.innerWidth>640)setMobileMoreOpen(false);};
    window.addEventListener('keydown',onEscape);
    window.addEventListener('resize',onWide);
    return ()=>{
      window.removeEventListener('keydown',onEscape);
      window.removeEventListener('resize',onWide);
    };
  },[]);
  const showCompany=(c:Company)=>{setSelectedCompany(c.id);visit('companyDetail');};
  const addCompany=(form:NewCompanyForm)=>{
    const plan=loadCatalog().find(p=>p.id===form.package && p.active);
    if(!plan){setMessage('الباقة المحددة غير متاحة في كتالوج المعاينة. اختاري باقة فعّالة.');return;}
    const base=new Date();base.setDate(base.getDate()+form.trialDays);
    // Demo-only: do not retain ownerPassword or create fake backend UUIDs.
    const newCompany:Company={id:`DEMO-${Date.now()}`,name:form.name,slug:form.slug,phone:form.phone,owner:form.owner,ownerUsername:form.ownerUsername,ownerPhone:form.ownerPhone,governorate:'غير محددة',package:form.package,status:'trial',tenantStatus:'active',subscriptionStatus:'trial',subscribers:0,limit:plan.subscriber_limit,towers:0,towerLimit:plan.tower_limit,expiry:toIsoLocalDate(base)};setCompanies(prev=>[newCompany,...prev]);setAddOpen(false);visit('companies');setMessage('تمت إضافة شركة تجريبية داخل الواجهة. لم تُرسل أي بيانات إلى السيرفر.');};
  const saveRenew=(months:number)=>{if(!currentRenew)return;setCompanies(prev=>prev.map(c=>{if(c.id!==currentRenew.id)return c;const today=new Date();const original=new Date(c.expiry+'T00:00:00');const base=original>today?original:today;base.setMonth(base.getMonth()+months);return {...c,expiry:`${base.getFullYear()}-${String(base.getMonth()+1).padStart(2,'0')}-${String(base.getDate()).padStart(2,'0')}`,status:'active',subscriptionStatus:'active',tenantStatus:'active'};}));setRenewCompany(null);setMessage('تم تغيير تاريخ الانتهاء ضمن البيانات التجريبية فقط — لا يوجد تحديث حقيقي للسيرفر.');};
  const applyCompanyAction=(days:number,reason:string)=>{
    if(!companyAction||!selectedActionCompany)return;
    const {kind,id}=companyAction;
    const label=selectedActionCompany.name;
    setCompanyAction(null);
    if(kind==='reset'){
      setMessage(`محاكاة فقط: لم يتم إرسال رابط إعادة تعيين للمالك في ${label}، ولا تغيير كلمة المرور.`);
      return;
    }
    // Local UI preview, not a license enforcement policy.
    if(kind==='trial' && selectedActionCompany.status==='active'){
      setMessage('الشركة لديها ترخيص فعّال. تم منع استبداله بتجربة مجانية؛ اتفقي مع التيم على سياسة المنح أولاً.');
      return;
    }
    const today=new Date();
    const todayIso=[today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-');
    if(kind==='resume' && selectedActionCompany.expiry < todayIso){
      setMessage('ترخيص الشركة منتهي؛ التجديد لازم يسبق إعادة التفعيل. لم تُغيّر البيانات.');
      return;
    }
    setCompanies(old=>old.map(c=>{
      if(c.id!==id)return c;
      if(kind==='suspend')return {...c,previousStatus:(c.status==='trial'?'trial':'active') as 'trial' | 'active',status:'suspended' as Status,tenantStatus:'suspended' as const};
      if(kind==='resume')return {...c,status:(c.previousStatus==='trial'?'trial':'active') as Status,tenantStatus:'active' as const,previousStatus:undefined};
      // In production the server establishes trial start/expiration times.
      const d=new Date(today.getFullYear(),today.getMonth(),today.getDate(),12);
      d.setDate(d.getDate()+days);
      const expiry=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
      return {...c,status:'trial' as Status,tenantStatus:'active' as const,subscriptionStatus:'trial' as const,expiry,previousStatus:undefined};
    }));
    const suffix=kind==='trial'?` (${days} يوم)` : kind==='suspend'?`، السبب: ${reason}`:'';
    setMessage(`${kind==='suspend'?'إيقاف':kind==='resume'?'إعادة تفعيل':'منح تجربة'} ${label}${suffix} — داخل الواجهة التجريبية فقط، لم يُرسل شيء للخادم.`);
  };
  const openMore=()=>{setNotificationOpen(false);setMobileSearchOpen(false);setMobileMoreOpen(true);};
  if(!previewSession)return <SuperAdminLogin onPreview={()=>setPreviewSession(true)}/>;
  return <div className="app-shell" dir="rtl">
    <a className="kooma-skip-link" href="#kooma-main">تخطي القائمة إلى المحتوى</a>
    {sidebarOpen&&<button className="overlay" type="button" aria-label="إغلاق القائمة" onClick={()=>setSidebarOpen(false)}/>}
    <aside id="kooma-sidebar" className={`sidebar ${sidebarOpen?'open':''}`}><div className="brand kooma-brand-v6"><div className="brand-mark"><Network size={23}/></div><div className="kooma-brand-copy"><div className="brand-name">KOOMA <span>ISP OS</span></div><small>منصة إدارة مزودي خدمة الإنترنت</small></div><button className="mobile-close icon-btn" onClick={()=>setSidebarOpen(false)} aria-label="إغلاق القائمة"><X size={18}/></button></div>
      <div className="sidebar-section"><div className="kooma-sidebar-identity"><span className="kooma-id-pulse"/><span>مساحة إدارة KOOMA</span><small>وضع تجريبي</small></div><div className="kooma-nav-title">إدارة المنصة</div><nav aria-label="قائمة الإدارة">{nav.slice(0,5).map(item=><button key={item.page} className={`nav-item kooma-nav-${item.page} ${page===item.page||(page==='companyDetail'&&item.page==='companies')?'active':''}`} aria-current={page===item.page||(page==='companyDetail'&&item.page==='companies')?'page':undefined} onClick={()=>visit(item.page)}><span className="kooma-nav-icon" aria-hidden="true"><item.icon size={18} strokeWidth={1.9}/></span><span>{item.title}</span></button>)}<div className="kooma-nav-title kooma-nav-subtitle">النظام والخدمات</div>{nav.slice(5).map(item=><button key={item.page} className={`nav-item kooma-nav-${item.page} ${page===item.page?'active':''}`} aria-current={page===item.page?'page':undefined} onClick={()=>visit(item.page)}><span className="kooma-nav-icon" aria-hidden="true"><item.icon size={18} strokeWidth={1.9}/></span><span>{item.title}</span></button>)}</nav></div>
      <div className="sidebar-bottom"><div className="admin-avatar"><Users size={18}/></div><div><strong>سوبر أدمن المنصة</strong><small>وضع العرض التجريبي</small></div><button className="icon-btn" aria-label="الخروج من المعاينة التجريبية" onClick={()=>{setPreviewSession(false);setSidebarOpen(false);setMobileMoreOpen(false);setPage('dashboard');}}><LogOut size={17}/></button></div>
    </aside>
    <div className="main-area"><header className={`topbar kooma-final-topbar kooma-topbar-${page}`}><div className="topbar-right"><button className="menu-button icon-btn" aria-label="فتح القائمة" aria-controls="kooma-sidebar" aria-expanded={sidebarOpen} onClick={()=>setSidebarOpen(true)}><Menu size={22}/></button><span className="crumb-muted">المنصة</span><ChevronLeft size={13}/><span className={`kooma-header-page kooma-header-${page}`}><span className="kooma-header-icon" aria-hidden="true"><CurrentIcon size={18} strokeWidth={2}/></span><strong>{currentNavigation.title}</strong></span></div>
      <div className="v82-mobile-header-actions">
        <button type="button" className="mobile-search-toggle icon-btn" aria-label={mobileSearchOpen?'إغلاق البحث':'فتح البحث'} aria-expanded={mobileSearchOpen} onClick={()=>{setNotificationOpen(false);setMobileSearchOpen(v=>!v);}}><Search size={19}/></button>
        <div className="notification-anchor v82-mobile-notification">
          <button type="button" className={`round-btn v82-bell-button ${notificationOpen?'is-open':''}`} aria-label="الإشعارات التجريبية" aria-expanded={notificationOpen} onClick={()=>{setMobileSearchOpen(false);setNotificationOpen(v=>!v);}}><Bell size={19}/></button>
          {notificationOpen&&<div className="notifications-popover v82-notifications-popover" role="region" aria-label="إشعارات العرض"><strong>مركز الإشعارات</strong><p>ماكو إشعارات حقيقية حالياً. التحديثات الفورية راح تظهر بعد ربط خدمة الإشعارات.</p><button type="button" className="text-link" onClick={()=>setNotificationOpen(false)}>إغلاق</button></div>}
        </div>
      </div>
      <label className={`global-search ${mobileSearchOpen?'mobile-expanded':''}`}><Search size={17}/><input placeholder="بحث عن شركة، برج، معرف..." value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){visit('companies');setMessage('للبحث داخل الشركات استخدمي حقل البحث في صفحة إدارة الشركات.');}}}/></label>
      <span className={`mobile-current-page kooma-mobile-page kooma-header-${page}`} aria-live="polite"><span className="kooma-header-icon" aria-hidden="true"><CurrentIcon size={18} strokeWidth={2}/></span><span className="kooma-mobile-page-label">{currentNavigation.title}</span></span>
      <div className="topbar-left"><div className="uptime"><span className="live-indicator"/> البيانات تجريبية <b>Demo</b></div><button className="btn blue top-create" onClick={()=>setAddOpen(true)}><Plus size={16}/> شركة جديدة</button><div className="notification-anchor"><button className="round-btn" aria-label="الإشعارات" onClick={()=>setNotificationOpen(v=>!v)}><Bell size={18}/></button>{notificationOpen&&<div className="notifications-popover"><strong>مركز الإشعارات</strong><p>ماكو إشعارات حقيقية حالياً. ربط الإشعارات الحية ضمن المرحلة القادمة.</p><button className="text-link" onClick={()=>setNotificationOpen(false)}>إغلاق</button></div>}</div><button className="round-btn" aria-label="الإعدادات" onClick={()=>visit('settings')}><SlidersHorizontal size={18}/></button><button className="round-btn user-icon" aria-label="حساب الإدارة" onClick={()=>setMessage('إدارة حساب Super Admin تُنفّذ مع نظام المصادقة.')}> <Users size={18}/></button></div>
    </header>
    <div className="demo-banner"><Sparkles size={15}/> نسخة تجريبية للواجهات — جميع الإحصائيات والأسعار وعمليات الإضافة والتجديد محلية وغير متصلة بالسيرفر.</div>
    <main id="kooma-main" tabIndex={-1} className={`main-content v8-page v8-page-${page}`}>
      {page==='dashboard'&&<Dashboard companies={companies} onNew={()=>setAddOpen(true)} openCompany={showCompany} goCompanies={()=>visit('companies')} onInfo={setMessage}/>}
      {page==='companies'&&<Companies companies={companies} onNew={()=>setAddOpen(true)} openCompany={showCompany} onAction={(c,kind)=>setCompanyAction({id:c.id,kind})}/>}
      {page==='companyDetail'&&currentCompany&&<CompanyDetails company={currentCompany} onBack={()=>visit('companies')} onRenew={c=>setRenewCompany(c.id)} onAction={(c,kind)=>setCompanyAction({id:c.id,kind})}/>}
      {page==='plans'&&<Plans onInfo={setMessage} companies={companies}/>}
      {page==='field'&&<FieldSubscriptionsPage companies={companies} onCompany={showCompany}/>}
      {page==='payments'&&<PlatformPaymentsPage onInfo={setMessage}/>}
      {page==='support'&&<SupportPage onInfo={setMessage}/>}
      {page==='announcements'&&<AnnouncementsPage onInfo={setMessage}/>}
      {page==='audit'&&<AuditPage/>}
      {page==='settings'&&<SettingsPage onInfo={setMessage}/>}
    </main>
    </div>
    <nav className="mobile-bottom-nav" aria-label="التنقل السريع بالموبايل">
      {nav.filter(item=>['dashboard','companies','plans','payments'].includes(item.page)).map(item=><button key={item.page} type="button" className={page===item.page||(page==='companyDetail'&&item.page==='companies')?'active':''} aria-current={page===item.page||(page==='companyDetail'&&item.page==='companies')?'page':undefined} onClick={()=>visit(item.page)}><item.icon size={20} strokeWidth={2}/><span>{item.page==='companies'?'الشركات':item.page==='plans'?'الباقات':item.page==='payments'?'المدفوعات':'الرئيسية'}</span></button>)}
      <button type="button" className={['field','support','announcements','audit','settings'].includes(page)?'active v82-more-active':''} aria-label="فتح بقية أقسام الإدارة" aria-controls="v82-more-panel" aria-expanded={mobileMoreOpen} onClick={openMore}><Menu size={20}/><span>المزيد</span></button>
    </nav>
    {mobileMoreOpen&&<div className="v82-more-layer">
      <button type="button" className="v82-more-backdrop" aria-label="إغلاق قائمة المزيد" onClick={()=>setMobileMoreOpen(false)}/>
      <section id="v82-more-panel" className="v82-more-sheet" role="dialog" aria-modal="true" aria-labelledby="v82-more-title" dir="rtl">
        <div className="v82-sheet-handle" aria-hidden="true"/>
        <div className="v82-more-heading"><div className="v82-sheet-brand"><span className="v82-sheet-brandmark"><Network size={20}/></span><div><small>KOOMA ISP OS</small><h2 id="v82-more-title">كل أقسام المنصة</h2></div></div><button type="button" className="v82-sheet-close" autoFocus aria-label="إغلاق القائمة" onClick={()=>setMobileMoreOpen(false)}><X size={19}/></button></div>
        <p className="v82-more-intro">انتقلي بسرعة للقسم اللي تحتاجينه. المحتوى والعمليات هنا للعرض التجريبي.</p>
        <div className="v82-more-group-title"><span>بقية الأقسام</span><small>05 أقسام</small></div>
        <div className="v82-more-grid">
          {nav.filter(item=>['field','support','announcements','audit','settings'].includes(item.page)).map(item=><button key={item.page} type="button" className={`v82-more-tile v82-more-${item.page} ${page===item.page?'is-selected':''}`} aria-current={page===item.page?'page':undefined} onClick={()=>visit(item.page)}><span className="v82-more-tile-icon"><item.icon size={22} strokeWidth={1.9}/></span><span className="v82-more-tile-label">{item.title}</span><ChevronLeft size={15} className="v82-tile-arrow"/></button>)}
        </div>
        <div className="v82-more-bottom"><span className="v82-more-demo-dot"/> وضع العرض التجريبي <span>·</span> KOOMA Super Admin</div>
      </section>
    </div>}
    {addOpen&&<AddCompanyModal onClose={()=>setAddOpen(false)} onCreate={addCompany}/>}
    {currentRenew&&<RenewModal company={currentRenew} onClose={()=>setRenewCompany(null)} onSave={saveRenew}/>}
    {selectedActionCompany&&companyAction&&<CompanyActionDialog key={`${companyAction.id}-${companyAction.kind}`} company={selectedActionCompany} action={companyAction.kind} onClose={()=>setCompanyAction(null)} onConfirm={applyCompanyAction}/>}
    {message&&<div className="toast" role="status"><CircleAlert size={19}/><span>{message}</span><button className="icon-btn" onClick={()=>setMessage('')} aria-label="إغلاق التنبيه"><X size={16}/></button></div>}
  </div>;
}
