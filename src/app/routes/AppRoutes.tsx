import {LiveDashboard} from '../../modules/dashboard/ui/LiveDashboard';
import {Companies} from '../../modules/companies/ui/CompaniesPage';
import {CompanyDetails} from '../../modules/companies/ui/CompanyDetails';

import {Plans} from '../../modules/plans/ui/PlansPage';
import {RouteGuard} from '../../core/auth/RouteGuard';
import {hasPermission} from '../../core/auth/permissions';
import {FieldSubscriptionsPage} from '../../modules/subscriptions/ui/FieldSubscriptionsPage';
import {PaymentsWorkspace} from '../../modules/payments/ui/PaymentsWorkspace';
import {SettingsWorkspace} from '../../modules/settings/ui/SettingsWorkspace';
import {SupportPage} from '../../modules/support/ui/SupportPage';
import {LiveAnnouncements} from '../../modules/announcements/ui/LiveAnnouncements';
import {LiveActivity} from '../../modules/activity/ui/LiveActivity';

import type {AdminController} from '../controllers/useAdminController';

export function AppRoutes({state}:{state:AdminController}){
 const {session,page,setMessage,search,setSearch,apiDashboard,apiPlans,companies,fetching,setRefreshIndex,visit,setAddCompanyOpen,setRenewCompanyId,setCompanyAction,currentCompany,showCompany}=state;
 return <RouteGuard user={session.user} page={page}>
      {page==='dashboard'&&(apiDashboard?<LiveDashboard data={apiDashboard} onRefresh={()=>setRefreshIndex(i=>i+1)} onCompanies={()=>visit('companies')}/>:<div className="kooma-api-loading" role="status">{fetching?'جارٍ تحميل نظرة المنصة التشغيلية...':'تعذر عرض الإحصائيات. راجعي رسالة الاتصال وأعيدي المحاولة.'}</div>)}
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
      {page==='payments'&&<PaymentsWorkspace token={session.access_token} user={session.user} onInfo={setMessage} onRefresh={()=>setRefreshIndex(i=>i+1)} companies={companies}/>}
      {page==='support'&&<SupportPage token={session.access_token}/>}
      {page==='announcements'&&<LiveAnnouncements token={session.access_token} canManage={hasPermission(session.user,'manageTenants')} companies={companies}/>}
      {page==='audit'&&<LiveActivity token={session.access_token} canView={hasPermission(session.user,'viewPlatformStats')}/>}
      {page==='settings'&&<SettingsWorkspace token={session.access_token} user={session.user} onInfo={setMessage}/>}
      </RouteGuard>;
}
