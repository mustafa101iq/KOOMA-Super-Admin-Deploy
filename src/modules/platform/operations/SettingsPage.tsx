import {useState} from 'react';
import {Bell, Building2, LockKeyhole, Mail, MessageSquare, Save, Settings2, ShieldCheck} from 'lucide-react';
import {Notice, useDemoState, PageMasthead, DemoCallout, StatePill} from './shared';
type SettingsState={platformName:string;email:string;country:string;timezone:string;reminders:boolean;twoFactor:boolean;audit:boolean;maintenance:boolean};
const defaultSettings:SettingsState={platformName:'KOOMA ISP',email:'admin@example.test',country:'العراق',timezone:'Asia/Baghdad',reminders:true,twoFactor:true,audit:true,maintenance:false};
export function SettingsPage({ onInfo }: { onInfo: Notice }) {
  const [tab,setTab]=useState<'general'|'security'|'notifications'>('general');
  const [saved,setSaved]=useDemoState<SettingsState>('kooma-ui-v5-settings', defaultSettings);
  const [form,setForm]=useState<SettingsState>(saved);
  const dirty=JSON.stringify(form)!==JSON.stringify(saved);
  const change=<K extends keyof SettingsState>(field:K,value:SettingsState[K])=>setForm(current=>({...current,[field]:value}));
  const save=()=>{if(form.platformName.trim().length<3){onInfo('اسم المنصة لازم يتكون من 3 أحرف على الأقل.');return;}if(!/^\S+@\S+\.\S+$/.test(form.email)){onInfo('صيغة البريد الإلكتروني مو صحيحة.');return;}setSaved({...form});onInfo('انحفظت إعدادات تجريبية داخل الواجهة فقط.');};
  return <>
    <PageMasthead theme="settings" icon={Settings2} eyebrow="PREFERENCES / 07" title="إعدادات مساحة العمل" description="تعريف المنصة، سياسات الحماية، وقنوات التواصل. كل الخيارات هنا للعرض المحلي فقط." metric={dirty?'●':'✓'} metricLabel={dirty?'تغييرات غير محفوظة':'لا توجد تغييرات معلقة'}/>
    <DemoCallout>هذه الإعدادات تجريبية وتُحفظ في هذا المتصفح فقط، وليست في قاعدة بيانات. مفاتيح الأمان الحقيقية تتطلب تطبيق الصلاحيات من الـBackend، مو مجرد تغيير زر بالواجهة.</DemoCallout>
    <div className="admin-settings-grid"><div className="panel admin-settings-tabs" role="tablist" aria-label="تبويبات الإعدادات"><button role="tab" aria-selected={tab==='general'} className={tab==='general'?'active':''} onClick={()=>setTab('general')}><Settings2 size={17}/> معلومات المنصة</button><button role="tab" aria-selected={tab==='security'} className={tab==='security'?'active':''} onClick={()=>setTab('security')}><ShieldCheck size={17}/> الأمان والصلاحيات</button><button role="tab" aria-selected={tab==='notifications'} className={tab==='notifications'?'active':''} onClick={()=>setTab('notifications')}><Bell size={17}/> الإشعارات</button></div>
      <section className="panel admin-section-panel admin-settings-body">
        {tab==='general'&&<><div className="admin-settings-heading"><Building2 size={20}/><div><h2>معلومات المنصة</h2><p>بيانات واجهة الإدارة المركزية</p></div></div><div className="admin-settings-fields"><label className="admin-form-field">اسم المنصة<input value={form.platformName} onChange={e=>change('platformName',e.target.value)} maxLength={80}/></label><label className="admin-form-field">بريد التواصل الإداري<input dir="ltr" value={form.email} onChange={e=>change('email',e.target.value)} type="email"/></label><label className="admin-form-field">الدولة<input value={form.country} onChange={e=>change('country',e.target.value)}/></label><label className="admin-form-field">المنطقة الزمنية<select value={form.timezone} onChange={e=>change('timezone',e.target.value)}><option value="Asia/Baghdad">Asia/Baghdad</option><option value="UTC">UTC</option></select></label></div></>}
        {tab==='security'&&<><div className="admin-settings-heading"><LockKeyhole size={20}/><div><h2>الأمان والصلاحيات</h2><p>متطلبات مقترحة لمدير المنصة</p></div></div><Switch label="التحقق بخطوتين للمدير" note="في الإنتاج يجب فرضه عبر خدمة المصادقة على الخادم" checked={form.twoFactor} onChange={v=>change('twoFactor',v)}/><Switch label="سجل عمليات الإدارة" note="يجب أن يبقى مفعلاً دائماً في النظام الحقيقي" checked={form.audit} onChange={v=>change('audit',v)}/><Switch label="وضع الصيانة" note="تبديل تجريبي، لا يوقف أي خدمة فعلية" checked={form.maintenance} onChange={v=>change('maintenance',v)}/></>}
        {tab==='notifications'&&<><div className="admin-settings-heading"><Mail size={20}/><div><h2>قنوات التنبيه</h2><p>إعدادات إشعارات التراخيص والفواتير</p></div></div><Switch label="تذكيرات انتهاء التراخيص" note="لإرسال رسائل حقيقية نحتاج خدمة إرسال مرتبطة بالـBackend" checked={form.reminders} onChange={v=>change('reminders',v)}/><div className="admin-channel-list"><div><MessageSquare size={18}/><strong>WhatsApp</strong><StatePill kind="pending" label="غير متصل"/></div><div><Mail size={18}/><strong>البريد الإلكتروني</strong><StatePill kind="pending" label="غير متصل"/></div><div><Bell size={18}/><strong>Push Notifications</strong><StatePill kind="pending" label="غير متصل"/></div></div></>}
        <div className="admin-settings-actions"><button className="btn light" disabled={!dirty} onClick={()=>setForm({...saved})}>تراجع عن التعديلات</button><button className="btn blue" disabled={!dirty} onClick={save}><Save size={16}/> حفظ تجريبي</button></div>
      </section>
    </div>
  </>;
}
function Switch({ label,note,checked,onChange }: {label:string;note:string;checked:boolean;onChange:(v:boolean)=>void}) {
  return <label className="admin-switch-row"><span><strong>{label}</strong><small>{note}</small></span><input type="checkbox" role="switch" checked={checked} onChange={e=>onChange(e.target.checked)}/></label>;
}
