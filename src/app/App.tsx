import {allowNavigation} from '../shared/ui/unsavedChanges';
import {NotificationsCenter} from '../modules/platform/operations/NotificationsCenter';
import {useCallback,useEffect,useRef,useState} from 'react';
import { Bell, Building2, ChevronLeft, CircleAlert, Headphones, Layers3, LayoutDashboard, LogOut, Megaphone, Menu, Network, Plus, RadioTower, Search, Settings2, ShieldCheck, SlidersHorizontal, Sparkles, Users, Wallet, X } from 'lucide-react';
import {type Company,type Page,type NewCompanyForm} from '../mocks/data';
import { platformService } from '../core/api/platform.service';
import { CreationOutcomeUnknownError, PlatformApiError, requestPlatform } from '../core/api/client';
import type { CreateTenantRequest, PlatformDashboard, PlatformLoginSuccess, PlatformPlan, PlatformTenant } from '../core/api/platform.types';
import { toCompany } from '../core/api/adapters';
import { LiveDashboard } from '../modules/platform/dashboard/LiveDashboard';
import {Companies,CompanyDetails} from '../modules/platform/tenants/TenantsPage';
import {AddCompanyModal} from '../modules/platform/tenants/AddTenantModal';
import {RenewModal} from '../modules/platform/tenants/RenewSubscriptionModal';
import {CompanyActionDialog,type CompanyActionKind} from '../modules/platform/auth/CompanyAdminAccess';
import {Plans} from '../modules/platform/plans/PlansPage';
import {LoginPage} from '../modules/auth/ui/LoginPage';
import {RouteGuard} from '../core/auth/RouteGuard';
import {canAccessRoute,hasPermission,canReadPlans} from '../core/auth/permissions';
import {FieldSubscriptionsPage} from '../modules/platform/operations/FieldSubscriptionsPage';
import {PaymentsWorkspace,SettingsWorkspace} from '../modules/platform/operations/PlatformOperationsWorkspace';
import {SupportPage} from '../modules/platform/operations/SupportPage';
import {LiveAnnouncements} from '../modules/platform/operations/LiveAnnouncements';
import {LiveActivity} from '../modules/platform/operations/LiveActivity';
import {useDialogAccessibility} from '../shared/ui/useDialogAccessibility';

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
  useDialogAccessibility();
  // Real session lives in React memory only: no localStorage or token persistence.
  const [session,setSession] = useState<(PlatformLoginSuccess & {expiresAt:number}) | null>(null);
  const [apiDashboard,setApiDashboard] = useState<PlatformDashboard | null>(null);
  const [apiPlans,setApiPlans] = useState<PlatformPlan[] | null>(null);
  const [fetching,setFetching] = useState(false);
  const [dataErrors,setDataErrors] = useState<string[]>([]);
  const [refreshIndex,setRefreshIndex] = useState(0);
  const [authMessage,setAuthMessage] = useState('');
  const [page,setPage]=useState<Page>('dashboard');
  const [addCompanyOpen,setAddCompanyOpen]=useState(false);
  const [renewCompanyId,setRenewCompanyId]=useState<string|null>(null);
  const [companyAction,setCompanyAction]=useState<{id:string;kind:CompanyActionKind}|null>(null);
  const [temporaryPassword,setTemporaryPassword]=useState<string|null>(null);
  const [companies,setCompanies]=useState<Company[]>([]);
  const [selectedCompany,setSelectedCompany]=useState<string|null>(null);
  const [sidebarOpen,setSidebarOpen]=useState(false);
  const [mobileMoreOpen,setMobileMoreOpen]=useState(false);
  const [mobileSearchOpen,setMobileSearchOpen]=useState(false);
  const [message,setMessage]=useState('');
  const [notificationOpen,setNotificationOpen]=useState(false);
  const [search,setSearch]=useState('');
  const sessionEpoch=useRef(0);
  const clearSession = useCallback(() => {
    sessionEpoch.current++;
    setSession(null); setCompanies([]); setApiPlans(null); setApiDashboard(null);
    setPage('dashboard'); setSidebarOpen(false); setMobileMoreOpen(false);
    setAddCompanyOpen(false); setRenewCompanyId(null); setCompanyAction(null); setTemporaryPassword(null);
    setSelectedCompany(null); setSearch(''); setMessage(''); setNotificationOpen(false);
    setMobileSearchOpen(false); setDataErrors([]); setFetching(false);
  },[]);
  const signOut = useCallback(async () => {
    if(!allowNavigation())return;
    const previous=session;
    clearSession();
    if(previous)try { await platformService.logout(previous.access_token,previous.refresh_token); } catch { /* local session cleared */ }
  },[session,clearSession]);

  async function handleLogin(identifier:string,password:string) {
    clearSession();
    const loginEpoch=sessionEpoch.current;
    setAuthMessage('');
    let verifyingSession = false;
    try {
      const result = await platformService.login(identifier,password);
      if (!result.access_token || !result.user) throw new Error('عقد POST /auth/login غير مطابق: access_token أوuser مفقود.');
      // Verify the issued JWT and ensure the account is still enabled.
      verifyingSession = true;
      const me = await platformService.me(result.access_token);
      if (!me?.user || typeof me.user.active !== 'boolean') throw new PlatformApiError(200,'invalid_response','عقد GET /auth/me غير مطابق: user.active مفقود أوغير صالح.');
      if (!me.user?.active) throw new Error('حساب الإدارة غير نشط.');
      if(loginEpoch!==sessionEpoch.current)return;
      setCompanies([]); setApiPlans(null); setApiDashboard(null); setDataErrors([]);
      setSession({...result,user:me.user,expiresAt:Date.now()+Math.max(0,result.expires_in)*1000});
    } catch (error) {
      if (error instanceof TypeError) throw new Error('تعذر الوصول إلى API. تأكدي من الرابط والاتصال وإعدادات CORS لدى التيم.');
      if (error instanceof PlatformApiError && error.status===401) throw new Error(verifyingSession ? 'نجح طلب الدخول لكن GET /auth/me رفض تأكيد الجلسة (HTTP 401). راجعي توجيه المسارين إلى Backend نفسه.' : 'بيانات الدخول غير صحيحة أو الحساب غير مخوّل (POST /auth/login، HTTP 401).');
      throw error;
    }
  }

  // Read-only integration: never replace failed server responses with demo fixtures.
  useEffect(() => {
    if (!session) return;
    let current = true;
    const token=session.access_token;
    setFetching(true); setDataErrors([]);
    Promise.allSettled([
      hasPermission(session.user,'viewPlatformStats')?platformService.dashboard(token):Promise.resolve(null),
      hasPermission(session.user,'viewTenants')?platformService.tenants(token):Promise.resolve(null),
      canReadPlans(session.user)?platformService.plans(token):Promise.resolve(null)
    ] as const).then(results => {
      if (!current) return;
      if(results.some(r=>r.status==='rejected' && r.reason instanceof PlatformApiError && r.reason.status===401)){clearSession();return;}
      const errors:string[]=[];
      const labels=['الرئيسية','الشركات','الباقات'];
      results.forEach((result,index) => {
        if (result.status==='rejected') {
          const reason=result.reason as unknown;
          if(reason instanceof PlatformApiError && reason.status===401){setAuthMessage('انتهت جلسة الدخول. سجّلي الدخول من جديد.');clearSession();return;}
          errors.push(`${labels[index]}: ${reason instanceof Error ? reason.message : 'تعذر جلب البيانات'}`);
        }
      });
      if(results[0].status==='fulfilled')setApiDashboard(results[0].value);
      if(results[1].status==='fulfilled')setCompanies(results[1].value?.map(toCompany)??[]);
      if(results[2].status==='fulfilled')setApiPlans(results[2].value);
      setDataErrors(errors); setFetching(false);
    });
    return ()=>{current=false;};
  },[session,refreshIndex,clearSession]);

  useEffect(() => {
    if(!session)return;
    const remaining=session.expiresAt-Date.now();
    if(remaining<=0){clearSession();setAuthMessage('انتهت الجلسة، يرجى تسجيل الدخول مجدداً.');return;}
    const timeout=window.setTimeout(()=>{clearSession();setAuthMessage('انتهت الجلسة، يرجى تسجيل الدخول مجدداً.');},remaining);
    return ()=>window.clearTimeout(timeout);
  },[session,clearSession]);

  useEffect(()=>{
    const expired=()=>{clearSession();setAuthMessage('انتهت الجلسة؛ سجّلي الدخول مجدداً.');};
    window.addEventListener('kooma-session-expired',expired);
    return()=>window.removeEventListener('kooma-session-expired',expired);
  },[clearSession]);
  const currentCompany=companies.find(c=>c.id===selectedCompany);
  const currentNavigation = nav.find(item=>item.page===(page==='companyDetail'?'companies':page)) ?? nav[0];
  const CurrentIcon = currentNavigation.icon;
  const visit=(p:Page)=>{
    if(session && !canAccessRoute(session.user,p)){setMessage('هذا الحساب ما عنده صلاحية عرض هذا القسم.');return;}
    if(!allowNavigation())return;
    setPage(p);
    setSidebarOpen(false);
    setMobileMoreOpen(false);
    setNotificationOpen(false);
    setMobileSearchOpen(false);
    window.scrollTo({top:0,behavior:'smooth'});
  };
  // Only server-confirmed mutations update the UI. Never fabricate a company locally.
  function getActionError(error:unknown):string {
    if(error instanceof PlatformApiError) {
      if(error.status===403)return 'الحساب لا يملك صلاحية تنفيذ هذا الإجراء.';
      if(error.status===401)return 'انتهت صلاحية الدخول؛ سجّلي الدخول مرة ثانية.';
      return error.message || `تعذر تنفيذ الطلب (HTTP ${error.status}).`;
    }
    if(error instanceof TypeError)return 'تعذر الاتصال بالـBackend. تأكدي أن السيرفر المحلي شغّال.';
    return error instanceof Error ? error.message : 'حصل خطأ غير متوقع أثناء تنفيذ الطلب.';
  }

  async function createCompany(form:NewCompanyForm):Promise<PlatformTenant> {
    if(!session)throw new Error('سجّلي الدخول مجدداً.');
    if(!hasPermission(session.user,'manageTenants'))throw new Error('الحساب لا يملك صلاحية إضافة الشركات.');
    const plan=apiPlans?.find(p=>p.id===form.package&&p.active);
    if(!plan)throw new Error('الباقة المختارة غير متاحة في الـBackend، حدّثي قائمة الباقات.');
    const payload:CreateTenantRequest={
      name:form.name.trim(),slug:form.slug.trim(),phone:form.phone,
      timezone:'Asia/Baghdad',plan_id:plan.id,trial_days:form.trialDays,
      owner:{name:form.owner.trim(),username:form.ownerUsername.trim(),phone:form.ownerPhone,password:form.ownerPassword}
    };
    const attemptKey=`kooma-company-attempt:${session.user.id}:${payload.slug}`;
    if(sessionStorage.getItem(attemptKey))throw new CreationOutcomeUnknownError();
    sessionStorage.setItem(attemptKey,'pending');
    try {
      const created = await platformService.createTenant(session.access_token,payload);
      if (!created?.id || !created.owner?.id) throw new CreationOutcomeUnknownError();
      sessionStorage.setItem(attemptKey,'confirmed');
      setRefreshIndex(v=>v+1);
      visit('companies');
      return created;
    } catch(error) {
      if(error instanceof PlatformApiError && error.status>=400 && error.status<500 && error.code!=='invalid_response') {
        sessionStorage.removeItem(attemptKey);
        throw error;
      }
      setRefreshIndex(v=>v+1);
      throw new CreationOutcomeUnknownError();
    }
  }

  async function renewCompany(months:number):Promise<void> {
    if(!session||!renewCompanyId)throw new Error('تعذر تحديد الشركة أو الجلسة.');
    if(!hasPermission(session.user,'manageSubscriptions'))throw new Error('الحساب غير مخوّل.');
    if(!Number.isInteger(months)||months<1||months>12)throw new Error('اختاري مدة تجديد صحيحة.');
    try {
      await platformService.renew(session.access_token,renewCompanyId,months);
      setRenewCompanyId(null);
      setRefreshIndex(v=>v+1);
      setMessage(`تم تجديد الترخيص لمدة ${months} شهر على الخادم. تم تحديث البيانات.`);
    } catch(error) {throw new Error(getActionError(error));}
  }

  async function confirmCompanyAction(days:number,reason:string):Promise<void> {
    if(!session||!companyAction)throw new Error('تعذر تحديد الشركة أو الجلسة.');
    if(!hasPermission(session.user,companyAction.kind==='trial'?'manageSubscriptions':'manageTenants'))throw new Error('الحساب غير مخوّل.');
    const actionEpoch=sessionEpoch.current;
    const company=companies.find(c=>c.id===companyAction.id);
    if(!company)throw new Error('الشركة غير موجودة بالقائمة المحمّلة.');
    try {
      const {kind,id}=companyAction;
      if(kind==='suspend') {
        if(reason.trim().length<5)throw new Error('أدخلي سبب إيقاف واضح.');
        await platformService.suspend(session.access_token,id,reason.trim());
      } else if(kind==='resume') {
        await platformService.activate(session.access_token,id);
      } else if(kind==='trial') {
        // Starting a trial replaces the paid subscription in the current Backend.
        if(company.subscriptionStatus==='active')throw new Error('لا يمكن استبدال اشتراك مدفوع فعال بتجربة مجانية.');
        if(!Number.isInteger(days)||days<1||days>90)throw new Error('الأيام لازم من 1 إلى 90.');
        await platformService.startTrial(session.access_token,id,days);
      } else if(kind==='reset') {
        // Explicit null asks the Backend to generate a one-time password.
        // Do not place the returned password in a toast, URL or persistent storage.
        const response=await requestPlatform<{owner_id:string;temporary_password:string|null}>(
          `/tenants/${encodeURIComponent(id)}/reset-owner-password`,{
            method:'POST',accessToken:session.access_token,
            body:JSON.stringify({new_password:null}),
          }
        );
        if(!response.temporary_password)throw new Error('غيّر الخادم كلمة المرور، لكنه لم يرجع كلمة مرور مؤقتة. راجعي المسؤول التقني.');
        if(actionEpoch!==sessionEpoch.current)return;
        setTemporaryPassword(response.temporary_password);
      }
      if(actionEpoch!==sessionEpoch.current)return;
      setCompanyAction(null);
      setRefreshIndex(v=>v+1);
      if(kind!=='reset')setMessage('تم تنفيذ الإجراء على Backend KOOMA وتحديث بيانات الشركات.');
    } catch(error) {throw new Error(getActionError(error));}
  }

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
  const openMore=()=>{setNotificationOpen(false);setMobileSearchOpen(false);setMobileMoreOpen(true);};
  if(!session)return <LoginPage onLogin={handleLogin} message={authMessage}/>;
  return <div className="app-shell" dir="rtl">
    <a className="kooma-skip-link" href="#kooma-main">تخطي القائمة إلى المحتوى</a>
    {sidebarOpen&&<button className="overlay" type="button" aria-label="إغلاق القائمة" onClick={()=>setSidebarOpen(false)}/>}
    <aside id="kooma-sidebar" className={`sidebar ${sidebarOpen?'open':''}`}><div className="brand kooma-brand-v6"><div className="brand-mark"><Network size={23}/></div><div className="kooma-brand-copy"><div className="brand-name">KOOMA <span>ISP OS</span></div><small>منصة إدارة مزودي خدمة الإنترنت</small></div><button className="mobile-close icon-btn" onClick={()=>setSidebarOpen(false)} aria-label="إغلاق القائمة"><X size={18}/></button></div>
      <div className="sidebar-section"><div className="kooma-sidebar-identity"><span className="kooma-id-pulse"/><span>مساحة إدارة KOOMA</span><small>الاتصال المباشر</small></div><div className="kooma-nav-title">إدارة المنصة</div><nav aria-label="قائمة الإدارة">{nav.slice(0,5).filter(item=>canAccessRoute(session.user,item.page)).map(item=><button key={item.page} className={`nav-item kooma-nav-${item.page} ${page===item.page||(page==='companyDetail'&&item.page==='companies')?'active':''}`} aria-current={page===item.page||(page==='companyDetail'&&item.page==='companies')?'page':undefined} onClick={()=>visit(item.page)}><span className="kooma-nav-icon" aria-hidden="true"><item.icon size={18} strokeWidth={1.9}/></span><span>{item.title}</span></button>)}<div className="kooma-nav-title kooma-nav-subtitle">النظام والخدمات</div>{nav.slice(5).filter(item=>canAccessRoute(session.user,item.page)).map(item=><button key={item.page} className={`nav-item kooma-nav-${item.page} ${page===item.page?'active':''}`} aria-current={page===item.page?'page':undefined} onClick={()=>visit(item.page)}><span className="kooma-nav-icon" aria-hidden="true"><item.icon size={18} strokeWidth={1.9}/></span><span>{item.title}</span></button>)}</nav></div>
      <div className="sidebar-bottom"><div className="admin-avatar"><Users size={18}/></div><div><strong>{session.user.name || 'إدارة المنصة'}</strong><small>{session.user.role}</small></div><button className="icon-btn" aria-label="تسجيل الخروج" onClick={()=>{void signOut();}}><LogOut size={17}/></button></div>
    </aside>
    <div className="main-area"><header className={`topbar kooma-final-topbar kooma-topbar-${page}`}><div className="topbar-right"><button className="menu-button icon-btn" aria-label="فتح القائمة" aria-controls="kooma-sidebar" aria-expanded={sidebarOpen} onClick={()=>setSidebarOpen(true)}><Menu size={22}/></button><span className="crumb-muted">المنصة</span><ChevronLeft size={13}/><span className={`kooma-header-page kooma-header-${page}`}><span className="kooma-header-icon" aria-hidden="true"><CurrentIcon size={18} strokeWidth={2}/></span><strong>{currentNavigation.title}</strong></span></div>
      <div className="v82-mobile-header-actions">
        <button type="button" className="mobile-search-toggle icon-btn" aria-label={mobileSearchOpen?'إغلاق البحث':'فتح البحث'} aria-expanded={mobileSearchOpen} onClick={()=>{setNotificationOpen(false);setMobileSearchOpen(v=>!v);}}><Search size={19}/></button>
        <div className="notification-anchor v82-mobile-notification">
          <button type="button" className={`round-btn v82-bell-button ${notificationOpen?'is-open':''}`} aria-label="مركز إشعارات المنصة" aria-expanded={notificationOpen} onClick={()=>{setMobileSearchOpen(false);setNotificationOpen(v=>!v);}}><Bell size={19}/></button>
          {notificationOpen&&<NotificationsCenter onClose={()=>setNotificationOpen(false)} onNavigate={visit}/>}
        </div>
      </div>
      <label className={`global-search ${mobileSearchOpen?'mobile-expanded':''}`}><Search size={17}/><input placeholder="بحث عن شركة، برج، معرف..." value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){visit('companies');}}}/></label>
      <span className={`mobile-current-page kooma-mobile-page kooma-header-${page}`} aria-live="polite"><span className="kooma-header-icon" aria-hidden="true"><CurrentIcon size={18} strokeWidth={2}/></span><span className="kooma-mobile-page-label">{currentNavigation.title}</span></span>
      <div className="topbar-left"><div className="uptime"><span className="live-indicator"/> اتصال Platform API <b>LIVE</b></div>{hasPermission(session.user,'manageTenants')&&<button className="btn blue top-create" onClick={()=>setAddCompanyOpen(true)}><Plus size={16}/> شركة جديدة</button>}<div className="notification-anchor"><button className="round-btn" aria-label="الإشعارات" onClick={()=>setNotificationOpen(v=>!v)}><Bell size={18}/></button>{notificationOpen&&<NotificationsCenter onClose={()=>setNotificationOpen(false)} onNavigate={visit}/>}</div><button className="round-btn" aria-label="الإعدادات" onClick={()=>visit('settings')}><SlidersHorizontal size={18}/></button><button className="round-btn user-icon" aria-label="حساب الإدارة" onClick={()=>setMessage(`المسؤول: ${session.user.name} — ${session.user.username}`)}> <Users size={18}/></button></div>
    </header>
    <div className="demo-banner"><Sparkles size={15}/> البيانات التشغيلية حسب خدمات Platform API المتاحة. الفوترة والدعم المركزي والإعدادات العامة تنتظر عقود Backend؛ المعاينات التجريبية موسومة بوضوح.</div>
    {dataErrors.length>0&&<div className="kooma-api-status error" role="alert"><CircleAlert size={18}/><span>فشل تحميل بعض البيانات: {dataErrors.join(' | ')}</span><button type="button" onClick={()=>setRefreshIndex(i=>i+1)}>إعادة المحاولة</button></div>}
    <main id="kooma-main" tabIndex={-1} className={`main-content v8-page v8-page-${page}`}>
      <RouteGuard user={session.user} page={page}>
      {page==='dashboard'&&(apiDashboard?<LiveDashboard data={apiDashboard} onRefresh={()=>setRefreshIndex(i=>i+1)} onCompanies={()=>visit('companies')}/>:<div className="kooma-api-loading">{fetching?'جارٍ تحميل إحصائيات المنصة...':'تعذر عرض الإحصائيات. راجعي رسالة الاتصال وأعيدي المحاولة.'}</div>)}
      {page==='companies'&&(fetching && !companies.length?<div className="kooma-api-loading">جارٍ جلب الشركات من الخادم...</div>:<Companies user={session.user} globalQuery={search} onQueryChange={setSearch} companies={companies} onNew={()=>setAddCompanyOpen(true)} openCompany={showCompany} onAction={(c,kind)=>setCompanyAction({id:c.id,kind})}/>)}
      {page==='companyDetail'&&currentCompany&&<CompanyDetails user={session.user} company={currentCompany} token={session.access_token} onBack={()=>visit('companies')} onRenew={(c)=>setRenewCompanyId(c.id)} onAction={(c,kind)=>setCompanyAction({id:c.id,kind})}/>}


              {page === 'plans' && (
                  fetching && !apiPlans ? (
                      <div className="kooma-api-loading">
                          جارٍ جلب الباقات من الخادم...
                      </div>
                  ) : (
                      <Plans
                          canManage={hasPermission(session.user,'managePlans')}
                          onInfo={setMessage}
                          companies={companies}
                          serverPlans={apiPlans ?? []}
                          serverMrr={apiDashboard?.estimated_mrr}
                          accessToken={session.access_token}
                          onRefresh={() => setRefreshIndex(i => i + 1)}
                      />
                  )
              )}

              {page === 'field' && <FieldSubscriptionsPage companies={companies} onCompany={showCompany}/>}
      {page==='payments'&&<PaymentsWorkspace token={session.access_token} user={session.user} onInfo={setMessage} onRefresh={()=>setRefreshIndex(i=>i+1)}/>}
      {page==='support'&&<SupportPage onInfo={setMessage}/>}
      {page==='announcements'&&<LiveAnnouncements token={session.access_token} canManage={hasPermission(session.user,'manageTenants')}/>}
      {page==='audit'&&<LiveActivity token={session.access_token} canView={hasPermission(session.user,'viewPlatformStats')}/>}
      {page==='settings'&&<SettingsWorkspace token={session.access_token} user={session.user} onInfo={setMessage}/>}
      </RouteGuard>
    </main>
    </div>
    <nav className="mobile-bottom-nav" aria-label="التنقل السريع بالموبايل">
      {nav.filter(item=>canAccessRoute(session.user,item.page)).filter(item=>['dashboard','companies','plans','payments'].includes(item.page)).map(item=><button key={item.page} type="button" className={page===item.page||(page==='companyDetail'&&item.page==='companies')?'active':''} aria-current={page===item.page||(page==='companyDetail'&&item.page==='companies')?'page':undefined} onClick={()=>visit(item.page)}><item.icon size={20} strokeWidth={2}/><span>{item.page==='companies'?'الشركات':item.page==='plans'?'الباقات':item.page==='payments'?'المدفوعات':'الرئيسية'}</span></button>)}
      <button type="button" className={['field','support','announcements','audit','settings'].includes(page)?'active v82-more-active':''} aria-label="فتح بقية أقسام الإدارة" aria-controls="v82-more-panel" aria-expanded={mobileMoreOpen} onClick={openMore}><Menu size={20}/><span>المزيد</span></button>
    </nav>
    {mobileMoreOpen&&<div className="v82-more-layer">
      <button type="button" className="v82-more-backdrop" aria-label="إغلاق قائمة المزيد" onClick={()=>setMobileMoreOpen(false)}/>
      <section id="v82-more-panel" className="v82-more-sheet" role="dialog" aria-modal="true" aria-labelledby="v82-more-title" dir="rtl">
        <div className="v82-sheet-handle" aria-hidden="true"/>
        <div className="v82-more-heading"><div className="v82-sheet-brand"><span className="v82-sheet-brandmark"><Network size={20}/></span><div><small>KOOMA ISP OS</small><h2 id="v82-more-title">كل أقسام المنصة</h2></div></div><button type="button" className="v82-sheet-close" autoFocus aria-label="إغلاق القائمة" onClick={()=>setMobileMoreOpen(false)}><X size={19}/></button></div>
        <p className="v82-more-intro">انتقلي بسرعة للقسم اللي تحتاجينه. البيانات الفعلية متوفرة فقط بالأقسام التي تم ربطها بالخادم.</p>
        <div className="v82-more-group-title"><span>بقية الأقسام</span><small>05 أقسام</small></div>
        <div className="v82-more-grid">
          {nav.filter(item=>canAccessRoute(session.user,item.page)).filter(item=>['field','support','announcements','audit','settings'].includes(item.page)).map(item=><button key={item.page} type="button" className={`v82-more-tile v82-more-${item.page} ${page===item.page?'is-selected':''}`} aria-current={page===item.page?'page':undefined} onClick={()=>visit(item.page)}><span className="v82-more-tile-icon"><item.icon size={22} strokeWidth={1.9}/></span><span className="v82-more-tile-label">{item.title}</span><ChevronLeft size={15} className="v82-tile-arrow"/></button>)}
        </div>
        <div className="v82-more-bottom"><span className="v82-more-demo-dot"/> مزامنة Platform API <span>·</span> KOOMA Super Admin</div>
      </section>
    </div>}



    {addCompanyOpen&&hasPermission(session.user,'manageTenants')&&<AddCompanyModal onClose={()=>setAddCompanyOpen(false)} onCreate={createCompany} plans={apiPlans??[]} existingCompanies={companies}/>}
    {hasPermission(session.user,'manageSubscriptions')&&renewCompanyId&&companies.find(c=>c.id===renewCompanyId)&&<RenewModal company={companies.find(c=>c.id===renewCompanyId)!} onClose={()=>setRenewCompanyId(null)} onSave={renewCompany} monthlyPrice={apiPlans?.find(p=>p.id===companies.find(c=>c.id===renewCompanyId)?.package)?.monthly_price??null}/>}
    {companyAction&&hasPermission(session.user,companyAction.kind==='trial'?'manageSubscriptions':'manageTenants')&&companies.find(c=>c.id===companyAction.id)&&<CompanyActionDialog company={companies.find(c=>c.id===companyAction.id)!} action={companyAction.kind} onClose={()=>setCompanyAction(null)} onConfirm={confirmCompanyAction}/>}
    {temporaryPassword&&<div className="modal-backdrop" dir="rtl"><section className="modal compact-modal" role="dialog" aria-modal="true" aria-label="كلمة المرور المؤقتة للمالك">
      <div className="modal-header"><div><h2>كلمة مرور مؤقتة للمالك</h2><p>تظهر مرة واحدة فقط. انسخيها وسلّميها للمالك عبر قناة آمنة.</p></div></div>
      <div className="modal-body"><p className="demo-warning">لا تحفظيها في صور أو محادثات عامة. سيتم إخفاؤها عند الإغلاق.</p><input type="text" dir="ltr" aria-label="كلمة المرور المؤقتة" readOnly value={temporaryPassword} style={{width:'100%',padding:12,border:'1px solid #d5dce9',borderRadius:8}}/></div>
      <div className="modal-footer"><button type="button" className="btn light" onClick={()=>{void navigator.clipboard.writeText(temporaryPassword).catch(()=>setMessage('تعذّر النسخ التلقائي. انسخي كلمة المرور يدوياً.'));}}>نسخ كلمة المرور</button><button type="button" className="btn blue" onClick={()=>setTemporaryPassword(null)}>تم، إخفاء كلمة المرور</button></div>
    </section></div>}
    {message&&<div className="toast" role="status"><CircleAlert size={19}/><span>{message}</span><button className="icon-btn" onClick={()=>setMessage('')} aria-label="إغلاق التنبيه"><X size={16}/></button></div>}
  </div>;
}
