import {useFeatureService} from '../../../shared/hooks/useFeatureService';
import {staffService} from '../services/staff.service';
import {PlatformApiError,validationFields} from '../../../core/api/apiClient';
import {useCallback,useEffect,useState} from 'react';

import {type PlatformStaff} from '../../../core/api/operations.live';

import {empty} from '../models/staff.form';
import {isValidPhone,normalizePhone,PHONE_ERROR} from '../../../shared/format/format';
export function usePlatformStaffPanelController({token,ownId,canManage}:{token:string;ownId:string;canManage:boolean}) {
 const operationsApi=useFeatureService(staffService,'staff',['staff']);

  const [staff,setStaff]=useState<PlatformStaff[]>([]);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [fieldErrors,setFieldErrors]=useState<Record<string,string[]>>({});
  const [message,setMessage]=useState('');
  const [form,setForm]=useState(empty);
  const [showCreate,setShowCreate]=useState(false);
  const [editing,setEditing]=useState<PlatformStaff|null>(null);
  const [roles,setRoles]=useState<string[]>([]);
  const load=useCallback(async()=>{setLoading(true);setError('');try{setStaff(await operationsApi.staff(token));}catch(e){if(e instanceof PlatformApiError)setFieldErrors(validationFields(e.details));setError(e instanceof Error?e.message:'تعذر تحميل الموظفين');}finally{setLoading(false);}},[token]);
  useEffect(()=>{if(canManage)void load();else setLoading(false);},[canManage,load]);
  async function create(){
    if(busy)return;
    if(!form.name.trim()||!form.username.trim()||!form.phone.trim()||form.password.length<8){setError('أدخل الاسم، اسم المستخدم، الهاتف وكلمة مرور من 8 أحرف على الأقل.');return;}
    if(!isValidPhone(form.phone)){setFieldErrors({phone:[PHONE_ERROR]});setError(PHONE_ERROR);return;}
    try{setBusy(true);setError('');setFieldErrors({});await operationsApi.createStaff(token,{...form,name:form.name.trim(),username:form.username.trim(),phone:normalizePhone(form.phone)});setShowCreate(false);setForm(empty);setMessage('تم إنشاء الموظف على الخادم.');await load();}
    catch(e){if(e instanceof PlatformApiError)setFieldErrors(validationFields(e.details));setError(e instanceof Error?e.message:'فشل إنشاء الموظف');}finally{setBusy(false);}
  }
  const [pendingToggle,setPendingToggle]=useState<PlatformStaff|null>(null);
  /** Step 1: ask in an in-app dialog (replaces window.confirm). */
  function toggle(person:PlatformStaff){if(busy||person.id===ownId)return;setPendingToggle(person);}
  /** Step 2: confirmed → PATCH active. */
  async function confirmToggle(){
    const person=pendingToggle;if(!person||busy||person.id===ownId)return;setPendingToggle(null);
    try{setBusy(true);setError('');await operationsApi.updateStaff(token,person.id,{active:!person.active});setMessage('تم تحديث حالة الموظف على الخادم.');await load();}
    catch(e){if(e instanceof PlatformApiError)setFieldErrors(validationFields(e.details));setError(e instanceof Error?e.message:'تعذر تحديث حساب الموظف');}finally{setBusy(false);}
  }
  async function savePermissions(){
    if(!editing||busy)return;
    if(editing.id===ownId){setError('لا تغيّر صلاحيات حسابك من نفس الجلسة.');return;}
    try{setBusy(true);setError('');await operationsApi.setPermissions(token,editing.id,roles);setMessage('تم حفظ الصلاحيات في الخادم.');setEditing(null);await load();}
    catch(e){if(e instanceof PlatformApiError)setFieldErrors(validationFields(e.details));setError(e instanceof Error?e.message:'فشل تغيير الصلاحيات');}finally{setBusy(false);}
  }

 return {staff,loading,busy,error,setError,fieldErrors,setFieldErrors,message,form,setForm,showCreate,setShowCreate,editing,setEditing,roles,setRoles,load,create,toggle,pendingToggle,setPendingToggle,confirmToggle,savePermissions};
}
