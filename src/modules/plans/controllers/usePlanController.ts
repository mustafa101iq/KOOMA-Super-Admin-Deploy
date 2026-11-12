import {PlatformApiError,validationFields} from '../../../core/api/apiClient';
import {useEffect,useMemo,useRef,useState} from 'react';

import type {PlatformPlan} from '../../../core/api/api.types';
import type {Company} from '../../../mocks/data';

import {type PlanDraft} from '../ui/PlanEditor';
import {activeCompanyCount,activePaidCompanyCount,loadCatalog} from '../models/planCatalog';
import {catalogKey} from '../../../core/catalogRuntime';
import {plansService} from '../services/plans.service';
import {useMutation} from '@tanstack/react-query';

type Filter = 'all'|'active'|'inactive';
type Notice = {message: string; kind: 'success'|'error'};

export function usePlanController({
    canManage=false,
    companies,
    serverPlans,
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
  const createMutation=useMutation({mutationFn:([token,draft]:[string,PlanDraft])=>plansService.create(token,draft)});
  const updateMutation=useMutation({mutationFn:([token,id,draft]:[string,string,Partial<PlanDraft>])=>plansService.update(token,id,draft)});
  const disableMutation=useMutation({mutationFn:([token,id]:[string,string])=>plansService.disable(token,id)});
  const live = serverPlans !== undefined;
  const [plans,setPlans] = useState<PlatformPlan[]>(loadCatalog);
  const sourcePlans = serverPlans ?? plans;
  const [screen,setScreen] = useState<'catalog'|'editor'>('catalog');
  const [editingId,setEditingId] = useState<string|null>(null);
  const [query,setQuery] = useState('');
  const [filter,setFilter] = useState<Filter>('all');
  const [disableId,setDisableId] = useState<string|null>(null);
  const [notice,setNotice] = useState<Notice|null>(null);
  const [fieldErrors,setFieldErrors]=useState<Record<string,string[]>>({});
  const [saving,setSaving] = useState(false);
  const [updatingId,setUpdatingId] = useState<string|null>(null);
  const saveLocked = useRef(false);
  const statusLocked = useRef(false);

  const notify = (message:string,kind:Notice['kind']='success') =>
    setNotice({message,kind});
  const getErrorMessage = (error:unknown):string =>
    error instanceof Error ? error.message : 'حدث خطأ غير متوقع';

  useEffect(() => {
    if (!live) { try { sessionStorage.setItem(catalogKey,JSON.stringify(plans)); } catch { /* private mode */ } }
  },[plans,live]);
  useEffect(()=>{
    if(!notice)return;
    const timeout=window.setTimeout(()=>setNotice(null),notice.kind==='error'?10000:5500);
    return()=>window.clearTimeout(timeout);
  },[notice]);

  const rows=useMemo(()=>sourcePlans.map(p=>({...p,tenants_count:live ? p.tenants_count : activeCompanyCount(companies,p.id)}))
    .sort((a,b)=>a.sort_order-b.sort_order || a.id.localeCompare(b.id)),[sourcePlans,companies,live]);
  const visible=useMemo(()=>rows.filter(p=>
    (filter==='all'||p.active===(filter==='active')) &&
    `${p.name} ${p.id} ${p.description??''}`.toLowerCase().includes(query.trim().toLowerCase())
  ),[rows,filter,query]);
  const activePlans=rows.filter(p=>p.active).length;
  const attachedTenants=rows.reduce((acc,p)=>acc+p.tenants_count,0);
  const demoMrr=rows.reduce((acc,p)=>acc+(p.active?activePaidCompanyCount(companies,p.id)*p.monthly_price:0),0);
  const editing=rows.find(x=>x.id===editingId);
  const disabling=rows.find(x=>x.id===disableId);

  function openEditor(id:string|null=null){
    if(!canManage)return;
    if(saving || updatingId !== null)return;
    setEditingId(id);
    setScreen('editor');setFieldErrors({});
    setNotice(null);
  }

  async function savePlan(draft:PlanDraft){
    if(!canManage)return;
    if(saveLocked.current)return;
    saveLocked.current=true;
    setSaving(true);
    setNotice(null);
    const wasEditing=Boolean(editingId);
    try {
      if(editingId && editing?.active && !draft.active && (editing.tenants_count ?? 0)>0){
        throw new Error('لا يمكن تعطيل باقة مرتبطة باشتراكات شركات فعّالة أو تجريبية.');
      }
      if(live){
        if(editingId){
          const {id:ignoredId,...payload}=draft;
          void ignoredId;
          await updateMutation.mutateAsync([accessToken,editingId,payload]);
        }else{
          await createMutation.mutateAsync([accessToken,draft]);
        }
      }else if(editingId){
        setPlans(prev=>prev.map(plan=>plan.id===editingId?{...plan,...draft}:plan));
      }else{
        setPlans(prev=>[...prev,{...draft,tenants_count:0}]);
      }
      setEditingId(null);
      setScreen('catalog');
      notify(wasEditing
        ? (live?'تم تحديث الباقة على الخادم بنجاح.':'تم تعديل الباقة في المعاينة فقط.')
        : (live?'تمت إضافة الباقة على الخادم بنجاح.':'تمت إضافة الباقة في المعاينة فقط.'));
      if(live)onRefresh();
    }catch(error){
      if(error instanceof PlatformApiError)setFieldErrors(validationFields(error.details));
      // Keep the editor open and show this error next to its Save button.
      notify(`تعذر حفظ الباقة: ${getErrorMessage(error)}`,'error');
    }finally{
      saveLocked.current=false;
      setSaving(false);
    }
  }

  function disablePlan(plan:PlatformPlan){
    if(!canManage)return;
    if(saving || updatingId !== null || statusLocked.current)return;
    const associated=live ? (plan.tenants_count ?? 0) : activeCompanyCount(companies,plan.id);
    if(associated>0){
      notify('لا يمكن تعطيل باقة مرتبطة باشتراكات فعّالة أو تجريبية.','error');
      return;
    }
    setNotice(null);
    setDisableId(plan.id);
  }

  async function confirmDisable(){
    if(!canManage)return;
    if(!disableId || statusLocked.current)return;
    statusLocked.current=true;
    setUpdatingId(disableId);
    const id=disableId;
    try{
      if(live){
        // The backend uses DELETE as a soft-disable and rejects plans with active tenants.
        await disableMutation.mutateAsync([accessToken,id]);
      }else{
        setPlans(prev=>prev.map(p=>p.id===id?{...p,active:false}:p));
      }
      setDisableId(null);
      notify(live?'تم تعطيل الباقة على الخادم بنجاح.':'تم تعطيل الباقة في المعاينة فقط.');
      if(live)onRefresh();
    }catch(error){
      setDisableId(null);
      notify(`تعذر تعطيل الباقة: ${getErrorMessage(error)}`,'error');
    }finally{
      statusLocked.current=false;
      setUpdatingId(null);
    }
  }

  async function activatePlan(plan:PlatformPlan){
    if(!canManage)return;
    if(saving || updatingId !== null || statusLocked.current)return;
    statusLocked.current=true;
    setUpdatingId(plan.id);
    setNotice(null);
    try{
      if(live){
        await updateMutation.mutateAsync([accessToken,plan.id,{active:true}]);
      }else{
        setPlans(prev=>prev.map(p=>p.id===plan.id?{...p,active:true}:p));
      }
      notify(live?'تمت إعادة تفعيل الباقة على الخادم بنجاح.':'تمت إعادة تفعيل الباقة في المعاينة فقط.');
      if(live)onRefresh();
    }catch(error){
      notify(`تعذر تفعيل الباقة: ${getErrorMessage(error)}`,'error');
    }finally{
      statusLocked.current=false;
      setUpdatingId(null);
    }
  }

  return {live,plans,setPlans,sourcePlans,screen,setScreen,editingId,setEditingId,query,setQuery,filter,setFilter,disableId,setDisableId,notice,setNotice,fieldErrors,setFieldErrors,saving,setSaving,updatingId,setUpdatingId,saveLocked,statusLocked,notify,getErrorMessage,rows,visible,activePlans,attachedTenants,demoMrr,editing,disabling,openEditor,savePlan,disablePlan,confirmDisable,activatePlan};
}
