import type {CompanyRequest} from '../models/company.request';
import {useEffect,useRef,useState} from 'react';
import {useMutation} from '@tanstack/react-query';
import type {Session} from '../../../core/auth/session';
import {hasPermission} from '../../../core/auth/permissions';
import {CreationOutcomeUnknownError,PlatformApiError} from '../../../core/api/apiClient';
import type {PlatformPlan,PlatformTenant} from '../../../core/api/api.types';
import type {Company} from '../models/company.response';
import type {NewCompanyForm} from '../models/company.form';
import type {Page} from '../../../mocks/data';
import type {CompanyActionKind} from '../models/company.action';
import {companyService} from '../services/company.service';
export function useCompanyController(session:Session,companies:Company[],apiPlans:PlatformPlan[]|null,refresh:()=>void,visit:(p:Page)=>void,setMessage:(m:string)=>void){
 const sessionEpoch=useRef(0);
 useEffect(()=>()=>{sessionEpoch.current++;},[]);
 const setRefreshIndex=(_update:(v:number)=>number)=>refresh();
  const [addCompanyOpen,setAddCompanyOpen]=useState(false);
  const [renewCompanyId,setRenewCompanyId]=useState<string|null>(null);
  const [companyAction,setCompanyAction]=useState<{id:string;kind:CompanyActionKind}|null>(null);
  const [temporaryPassword,setTemporaryPassword]=useState<string|null>(null);
  const [selectedCompany,setSelectedCompany]=useState<string|null>(null);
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
    const payload:CompanyRequest={
      name:form.name.trim(),slug:form.slug.trim(),phone:form.phone,
      timezone:'Asia/Baghdad',plan_id:plan.id,trial_days:form.trialDays,
      owner:{name:form.owner.trim(),username:form.ownerUsername.trim(),phone:form.ownerPhone,password:form.ownerPassword}
    };
    const attemptKey=`kooma-company-attempt:${session.user.id}:${payload.slug}`;
    if(sessionStorage.getItem(attemptKey))throw new CreationOutcomeUnknownError();
    sessionStorage.setItem(attemptKey,'pending');
    try {
      const created = await companyService.createTenant(session.access_token,payload);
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
      await companyService.renew(session.access_token,renewCompanyId,months);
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
        await companyService.suspend(session.access_token,id,reason.trim());
      } else if(kind==='resume') {
        await companyService.activate(session.access_token,id);
      } else if(kind==='trial') {
        // Starting a trial replaces the paid subscription in the current Backend.
        if(company.subscriptionStatus==='active')throw new Error('لا يمكن استبدال اشتراك مدفوع فعال بتجربة مجانية.');
        if(!Number.isInteger(days)||days<1||days>90)throw new Error('الأيام لازم من 1 إلى 90.');
        await companyService.startTrial(session.access_token,id,days);
      } else if(kind==='reset') {
        // Explicit null asks the Backend to generate a one-time password.
        // Do not place the returned password in a toast, URL or persistent storage.
        const response=await companyService.resetOwner(session.access_token,id);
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

 const create=useMutation({mutationFn:createCompany,retry:false,gcTime:0});
 const renew=useMutation({mutationFn:renewCompany,retry:false,gcTime:0});
 const action=useMutation({mutationFn:({days,reason}:{days:number;reason:string})=>confirmCompanyAction(days,reason),retry:false,gcTime:0});
 return {addCompanyOpen,setAddCompanyOpen,renewCompanyId,setRenewCompanyId,companyAction,setCompanyAction,temporaryPassword,setTemporaryPassword,selectedCompany,setSelectedCompany,
 createCompany:async(form:NewCompanyForm)=>{try{return await create.mutateAsync(form);}finally{create.reset();}},
 renewCompany:async(months:number)=>{try{await renew.mutateAsync(months);}finally{renew.reset();}},
 confirmCompanyAction:async(days:number,reason:string)=>{try{await action.mutateAsync({days,reason});}finally{action.reset();}}};
}
