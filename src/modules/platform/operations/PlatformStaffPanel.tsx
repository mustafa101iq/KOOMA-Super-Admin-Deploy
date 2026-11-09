import {PlatformApiError,validationFields} from '../../../core/api/client';
import {useCallback,useEffect,useState} from 'react';
import {LockKeyhole,Plus,RefreshCcw,ShieldCheck,Users} from 'lucide-react';
import {operationsApi,PLATFORM_PERMISSIONS,type PlatformStaff,type StaffRole} from '../../../core/api/operations.live';

const roleNames:Record<StaffRole,string>={superAdmin:'مدير عام',ops:'تشغيل',billing:'فوترة',support:'دعم'};
const permissionNames:Record<string,string>={viewTenants:'عرض الشركات',manageTenants:'إدارة الشركات',managePlans:'إدارة الباقات',manageSubscriptions:'إدارة الاشتراكات',reviewUpgradeRequests:'اعتماد الترقيات',viewPlatformStats:'عرض الإحصائيات',managePlatformStaff:'إدارة الموظفين'};
const empty={name:'',username:'',phone:'',password:'',role:'ops' as StaffRole};
export function PlatformStaffPanel({token,ownId,canManage}:{token:string;ownId:string;canManage:boolean}) {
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
    if(!form.name.trim()||!form.username.trim()||!form.phone.trim()||form.password.length<8){setError('أدخلي الاسم، اسم المستخدم، الهاتف وكلمة مرور من 8 أحرف على الأقل.');return;}
    try{setBusy(true);setError('');setFieldErrors({});await operationsApi.createStaff(token,{...form,name:form.name.trim(),username:form.username.trim(),phone:form.phone.trim()});setShowCreate(false);setForm(empty);setMessage('تم إنشاء الموظف على الخادم.');await load();}
    catch(e){if(e instanceof PlatformApiError)setFieldErrors(validationFields(e.details));setError(e instanceof Error?e.message:'فشل إنشاء الموظف');}finally{setBusy(false);}
  }
  async function toggle(person:PlatformStaff){
    if(busy||person.id===ownId)return;
    if(!window.confirm(`${person.active?'تعطيل':'تفعيل'} حساب ${person.name}؟`))return;
    try{setBusy(true);setError('');await operationsApi.updateStaff(token,person.id,{active:!person.active});setMessage('تم تحديث حالة الموظف على الخادم.');await load();}
    catch(e){if(e instanceof PlatformApiError)setFieldErrors(validationFields(e.details));setError(e instanceof Error?e.message:'تعذر تحديث حساب الموظف');}finally{setBusy(false);}
  }
  async function savePermissions(){
    if(!editing||busy)return;
    if(editing.id===ownId){setError('لا تغيّرين صلاحيات حسابج من نفس الجلسة.');return;}
    try{setBusy(true);setError('');await operationsApi.setPermissions(token,editing.id,roles);setMessage('تم حفظ الصلاحيات في الخادم.');setEditing(null);await load();}
    catch(e){if(e instanceof PlatformApiError)setFieldErrors(validationFields(e.details));setError(e instanceof Error?e.message:'فشل تغيير الصلاحيات');}finally{setBusy(false);}
  }
  return <section className="panel kooma-live-panel" dir="rtl">
    <div className="kooma-live-heading"><div><span className="kooma-live-eyebrow">LIVE · PLATFORM API</span><h2><Users size={21}/> موظفو KOOMA وصلاحياتهم</h2><p>إدارة موظفي المنصة فقط، مو موظفي الشركات المشتركة.</p></div><div className="kooma-live-actions"><button className="btn light" disabled={busy||loading||!canManage} onClick={()=>void load()}><RefreshCcw size={16}/> تحديث</button><button className="btn blue" disabled={!canManage||busy} onClick={()=>{setShowCreate(true);setError('');setFieldErrors({});}}><Plus size={16}/> موظف جديد</button></div></div>
    {!canManage&&<p className="kooma-live-muted"><LockKeyhole size={16}/> حسابج لا يملك صلاحية managePlatformStaff.</p>}
    {error&&<p className="kooma-live-error" role="alert">{error}</p>}{message&&<p className="kooma-live-success" role="status">{message}</p>}
    {canManage&&(loading?<p>جارٍ تحميل الموظفين...</p>:<div className="kooma-live-records">{staff.map(x=><article className="kooma-live-record" key={x.id}><div><strong>{x.name}</strong><small dir="ltr">{x.username} · {x.phone}</small><small>{roleNames[x.role]??x.role} · {x.permissions.length} صلاحيات</small></div><div className="kooma-live-actions"><span className="kooma-live-state">{x.active?'فعّال':'معطّل'}</span><button className="btn light" disabled={busy||x.id===ownId} onClick={()=>{setEditing(x);setRoles([...x.permissions]);setError('');}}><ShieldCheck size={16}/> الصلاحيات</button><button className="btn light" disabled={busy||x.id===ownId} onClick={()=>void toggle(x)}>{x.active?'تعطيل':'تفعيل'}</button></div></article>)}{staff.length===0&&<p className="kooma-live-muted">لا توجد بيانات موظفين.</p>}</div>)}
    {showCreate&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget&&!busy)setShowCreate(false);}}><section role="dialog" aria-modal="true" aria-labelledby="create-staff-title" className="modal compact-modal kooma-live-dialog"><div className="modal-header"><h2 id="create-staff-title">موظف KOOMA جديد</h2></div><div className="modal-body kooma-live-form"><label>الاسم<input value={form.name} onChange={e=>{setFieldErrors({});setForm(v=>({...v,name:e.target.value}));}}/>{fieldErrors.name?.length&&<small className="error" role="alert">{fieldErrors.name.join(" ")}</small>}</label><label>اسم المستخدم<input dir="ltr" value={form.username} onChange={e=>{setFieldErrors({});setForm(v=>({...v,username:e.target.value}));}}/>{fieldErrors.username?.length&&<small className="error" role="alert">{fieldErrors.username.join(" ")}</small>}</label><label>رقم الهاتف<input dir="ltr" value={form.phone} onChange={e=>{setFieldErrors({});setForm(v=>({...v,phone:e.target.value}));}}/>{fieldErrors.phone?.length&&<small className="error" role="alert">{fieldErrors.phone.join(" ")}</small>}</label><label>كلمة المرور الجديدة<input type="password" autoComplete="new-password" value={form.password} onChange={e=>{setFieldErrors({});setForm(v=>({...v,password:e.target.value}));}}/>{fieldErrors.password?.length&&<small className="error" role="alert">{fieldErrors.password.join(" ")}</small>}</label><label>الدور<select value={form.role} onChange={e=>{setFieldErrors({});setForm(v=>({...v,role:e.target.value as StaffRole}));}}>{(Object.keys(roleNames) as StaffRole[]).map(k=><option key={k} value={k}>{roleNames[k]}</option>)}</select></label>{error&&<p className="kooma-live-error" role="alert">{error}</p>}</div><div className="modal-footer"><button className="btn light" disabled={busy} onClick={()=>setShowCreate(false)}>إلغاء</button><button className="btn blue" disabled={busy} onClick={()=>void create()}>{busy?'جارٍ الإنشاء...':'إنشاء الموظف'}</button></div></section></div>}
    {editing&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget&&!busy)setEditing(null);}}><section role="dialog" aria-modal="true" aria-labelledby="staff-permissions-title" className="modal compact-modal kooma-live-dialog"><div className="modal-header"><h2 id="staff-permissions-title">صلاحيات {editing.name}</h2></div><div className="modal-body kooma-live-permissions">{PLATFORM_PERMISSIONS.map(k=><label key={k}><input type="checkbox" checked={roles.includes(k)} onChange={e=>setRoles(old=>e.target.checked?[...old,k]:old.filter(x=>x!==k))}/><span>{permissionNames[k]}</span></label>)}<p className="kooma-live-muted">الخادم يطبّق تبعيات الصلاحيات تلقائياً؛ راجعي القائمة بعد الحفظ.</p>{error&&<p className="kooma-live-error" role="alert">{error}</p>}</div><div className="modal-footer"><button className="btn light" disabled={busy} onClick={()=>setEditing(null)}>إلغاء</button><button className="btn blue" disabled={busy} onClick={()=>void savePermissions()}>{busy?'جارٍ الحفظ...':'حفظ الصلاحيات'}</button></div></section></div>}
  </section>;
}
