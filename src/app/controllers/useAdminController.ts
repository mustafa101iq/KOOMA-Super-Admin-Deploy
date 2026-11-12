import {useQueryClient} from '@tanstack/react-query';
import {queryKeys} from '../../core/api/queryKeys';
import {useCompaniesQuery} from '../../modules/companies/controllers/useCompaniesQuery';
import {useDashboardQuery} from '../../modules/dashboard/controllers/useDashboardQuery';
import {usePlansQuery} from '../../modules/plans/controllers/usePlansQuery';
import {useCompanyController} from '../../modules/companies/controllers/useCompanyController';
import type {Session} from '../../core/auth/session';
import {allowNavigation} from '../../shared/hooks/unsavedChanges';

import {useEffect,useState} from 'react';

import {type Company,type Page} from '../../mocks/data';

import {canAccessRoute} from '../../core/auth/permissions';

import {useDialogAccessibility} from '../../shared/hooks/useDialogAccessibility';

import {nav} from '../routes/navigation';
export function useAdminController({session,signOut}:{session:Session;signOut:()=>Promise<void>}){
  useDialogAccessibility();
  const [page,setPage]=useState<Page>(()=>nav.find(item=>canAccessRoute(session.user,item.page))?.page??'dashboard');
  const [sidebarOpen,setSidebarOpen]=useState(false);
  const [mobileMoreOpen,setMobileMoreOpen]=useState(false);
  const [mobileSearchOpen,setMobileSearchOpen]=useState(false);
  const [message,setMessage]=useState('');
  const [notificationOpen,setNotificationOpen]=useState(false);
  const [search,setSearch]=useState('');
  const queryClient=useQueryClient();
  const dashboardQuery=useDashboardQuery(session);
  const companiesQuery=useCompaniesQuery(session);
  const plansQuery=usePlansQuery(session);
  const apiDashboard=dashboardQuery.data??null;
  const apiPlans=plansQuery.data??null;
  const companies=companiesQuery.data??[];
  const fetching=[dashboardQuery,companiesQuery,plansQuery].some(q=>q.isFetching);
  const dataErrors=[dashboardQuery,companiesQuery,plansQuery].flatMap(q=>q.error?[q.error.message]:[]);
  const setRefreshIndex=(_update:(v:number)=>number)=>{void queryClient.invalidateQueries({queryKey:queryKeys.user(session)});};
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
  const company=useCompanyController(session,companies,apiPlans,()=>setRefreshIndex(v=>v+1),visit,setMessage);
  const {addCompanyOpen,setAddCompanyOpen,renewCompanyId,setRenewCompanyId,companyAction,setCompanyAction,temporaryPassword,setTemporaryPassword,selectedCompany,setSelectedCompany,createCompany,renewCompany,confirmCompanyAction}=company;
  const currentCompany=companies.find(c=>c.id===selectedCompany);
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
  return {session,signOut,page,setPage,sidebarOpen,setSidebarOpen,mobileMoreOpen,setMobileMoreOpen,mobileSearchOpen,setMobileSearchOpen,message,setMessage,notificationOpen,setNotificationOpen,search,setSearch,queryClient,dashboardQuery,companiesQuery,plansQuery,apiDashboard,apiPlans,companies,fetching,dataErrors,setRefreshIndex,currentNavigation,CurrentIcon,visit,company,addCompanyOpen,setAddCompanyOpen,renewCompanyId,setRenewCompanyId,companyAction,setCompanyAction,temporaryPassword,setTemporaryPassword,selectedCompany,setSelectedCompany,createCompany,renewCompany,confirmCompanyAction,currentCompany,showCompany,openMore};
}
export type AdminController=ReturnType<typeof useAdminController>;
