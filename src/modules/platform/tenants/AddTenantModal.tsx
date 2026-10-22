import {useState} from 'react';
import { CheckCircle2, CircleAlert, X } from 'lucide-react';
import type {NewCompanyForm} from '../../../mocks/data';
import {loadCatalog} from '../plans/planCatalog';
import {formatIqd as money} from '../../../core/money';
export function AddCompanyModal({ onClose, onCreate }: {onClose:()=>void;onCreate:(info:NewCompanyForm)=>void}) {
  const availablePlans=loadCatalog().filter(p=>p.active);
  const [form,setForm]=useState<NewCompanyForm>({name:'',slug:'',phone:'',owner:'',ownerUsername:'',ownerPhone:'',ownerPassword:'',package:'start',trialDays:3});
  const [error,setError]=useState('');
  const update=(patch:Partial<NewCompanyForm>)=>setForm(previous=>({...previous,...patch}));
  const save=()=>{
    if(form.name.trim().length<3||! /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug)){setError('أدخلي اسم الشركة وslug إنكليزي صحيح، مثل alnoor-net.');return;}
    if(!/^07\d{9}$/.test(form.phone)||!/^07\d{9}$/.test(form.ownerPhone)){setError('رقم الشركة ورقم المالك لازم يبدأان بـ07 ويتكونان من 11 رقماً.');return;}
    if(form.owner.trim().length<3||form.ownerUsername.trim().length<3||form.ownerPassword.length<8){setError('أدخلي اسم المالك واسم المستخدم وكلمة مرور تجريبية من 8 أحرف على الأقل.');return;}
    if(!Number.isInteger(form.trialDays)||form.trialDays<1||form.trialDays>90){setError('عدد أيام التجربة لازم يكون من 1 إلى 90.');return;}
    onCreate({...form,name:form.name.trim(),slug:form.slug.trim(),owner:form.owner.trim(),ownerUsername:form.ownerUsername.trim()});
    update({ownerPassword:''});
  };
  return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-header"><div><h2 id="modal-title">إضافة شركة جديدة</h2><p>الحقول متوافقة مع CreatePlatformTenantRequest — معاينة فقط</p></div><button className="icon-btn" aria-label="إغلاق" onClick={onClose}><X/></button></div><div className="modal-body">
    <h3>1. معلومات الشبكة</h3><div className="form-grid"><label>اسم الشبكة<input value={form.name} placeholder="مثال: شبكة النور" onChange={e=>update({name:e.target.value})}/></label><label>المعرّف (slug)<input dir="ltr" value={form.slug} placeholder="alnoor-net" onChange={e=>update({slug:e.target.value.toLowerCase().replace(/[^a-z0-9-]/g,'')})}/></label><label>هاتف الشبكة<input dir="ltr" inputMode="numeric" maxLength={11} value={form.phone} placeholder="07701234567" onChange={e=>update({phone:e.target.value.replace(/\D/g,'')})}/></label></div>
    <h3>2. حساب المالك</h3><div className="form-grid"><label>اسم المالك<input value={form.owner} onChange={e=>update({owner:e.target.value})}/></label><label>اسم المستخدم<input dir="ltr" value={form.ownerUsername} onChange={e=>update({ownerUsername:e.target.value})}/></label><label>هاتف المالك<input dir="ltr" inputMode="numeric" maxLength={11} value={form.ownerPhone} placeholder="07701234567" onChange={e=>update({ownerPhone:e.target.value.replace(/\D/g,'')})}/></label><label>كلمة مرور أولية (للعرض فقط)<input type="password" autoComplete="new-password" value={form.ownerPassword} onChange={e=>update({ownerPassword:e.target.value})}/></label><label>عدد أيام التجربة<input type="number" min={1} max={90} value={form.trialDays} onChange={e=>update({trialDays:Number(e.target.value)})}/></label></div>
    <h3>3. باقة المنصة</h3><div className="modal-plans">{availablePlans.map(p=><label key={p.id} className={form.package===p.id?'selected':''}><input type="radio" name="plan" value={p.id} checked={form.package===p.id} onChange={()=>update({package:p.id})}/><span>{p.name}</span><small>{money(p.monthly_price)} / شهر</small></label>)}</div>
    {error&&<p className="error"><CircleAlert size={15}/>{error}</p>}<div className="demo-warning"><CircleAlert size={17}/> هذه معاينة فقط. لا تحفظ كلمات المرور في المتصفح. المحافظة مو ضمن حقول إنشاء شركة بالـBackend الحالي.</div>
    </div><div className="modal-footer"><button className="btn light" onClick={onClose}>إلغاء</button><button className="btn blue" onClick={save}><CheckCircle2 size={16}/> إضافة تجريبية</button></div></section></div>;
}

