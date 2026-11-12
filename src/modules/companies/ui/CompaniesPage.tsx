import type {PlatformUser} from '../../../core/api/api.types';
import {hasPermission} from '../../../core/auth/permissions';
import {usagePercent} from '../../../core/display';
import {useEffect,useMemo,useState} from 'react';
import {BadgeCheck,Building2,ChevronLeft,CircleAlert,Clock3,Plus,Search,SlidersHorizontal} from 'lucide-react';
import type {Company,Status} from '../models/company.response';
import {planLabel} from '../../../mocks/data';
import {Metric,statusText} from '../../../shared/ui/Metric';
import {CompanyActionMenu,type CompanyActionKind} from './CompanyAdminAccess';
import {PageMasthead} from '../../../shared/ui/platformSections';

export function Companies({ user,companies,onNew,openCompany,onAction,globalQuery,onQueryChange }: {user:PlatformUser;globalQuery:string;onQueryChange:(value:string)=>void;companies:Company[];onNew:()=>void;openCompany:(c:Company)=>void;onAction:(c:Company,action:CompanyActionKind)=>void}) {
  const [filter,setFilter]=useState<'all'|Status>('all');
  const [q,setQ]=useState(globalQuery);
  useEffect(()=>{setQ(globalQuery);},[globalQuery]);
  const filtered=useMemo(()=>companies.filter(c=>(filter==='all'||c.status===filter)&&(`${c.name} ${c.slug} ${c.phone} ${c.ownerPhone} ${c.ownerUsername} ${c.owner} ${c.id} ${c.governorate}`.toLocaleLowerCase().includes(q.trim().toLocaleLowerCase()))),[companies,filter,q]);
  return <><PageMasthead dataSource="api" theme="companies" icon={Building2} eyebrow="DIRECTORY / 01" title="الشركات، في مكان واحد" description="ملفات مزودي الخدمة، دورة التراخيص، سعة المشتركين والأبراج — نظرة واضحة على شبكة KOOMA." metric={String(companies.length).padStart(2,'0')} metricLabel="شركة في النظام" action={hasPermission(user,'manageTenants')&&<button className="btn blue" onClick={onNew}><Plus size={17}/> إضافة شركة جديدة</button>}/>
    <div className="company-metrics metrics-grid four"><Metric label="إجمالي الشبكات المسجلة" value={String(companies.length)} icon={Building2} foot="حسب Platform API" chip="LIVE"/><Metric label="اشتراكات فعالة لشركات غير موقوفة" value={String(companies.filter(c=>c.status==='active').length)} icon={BadgeCheck} tone="green" foot="حسب Platform API" chip="LIVE"/><Metric label="الفترة التجريبية" value={String(companies.filter(c=>c.status==='trial').length)} icon={Clock3} tone="gray" foot="حسب حالة الاشتراك" chip="Trial"/><Metric label="شركات موقوفة إدارياً" value={String(companies.filter(c=>c.status==='suspended').length)} icon={CircleAlert} tone="red" foot="إيقاف إداري" chip="Suspended"/></div>
    <article className="panel companies-panel"><div className="list-toolbar"><div className="toolbar-filters"><label className="search-input"><Search size={17}/><input aria-label="ابحث عن شركة" placeholder="بحث باسم الشركة، المالك، المحافظة أو الكود" value={q} onChange={e=>{setQ(e.target.value);onQueryChange(e.target.value);}}/></label><div className="select-wrap"><SlidersHorizontal size={15}/><select aria-label="الحالة" value={filter} onChange={e=>setFilter(e.target.value as typeof filter)}><option value="all">الحالة: الكل</option><option value="active">فعالة</option><option value="trial">تجريبية</option><option value="suspended">موقوفة</option><option value="expired">منتهية</option><option value="cancelled">ملغية</option></select></div></div><div className="tabs">{[{name:'الكل',value:'all'},{name:'الفعالة',value:'active'},{name:'التجريبية',value:'trial'},{name:'الموقوفة',value:'suspended'},{name:'المنتهية',value:'expired'}].map(t=><button key={t.value} className={filter===t.value?'active':''} onClick={()=>setFilter(t.value as typeof filter)}>{t.name}</button>)}</div></div>
      <div className="table-scroll company-list-table"><table className="data-table detailed"><thead><tr><th>الشركة والكود</th><th>المالك والمحافظة</th><th>باقة المنصة</th><th>المشتركون (الفعلي / الحد)</th><th>الأبراج</th><th>الحالة</th><th>انتهاء الترخيص</th><th>الإجراءات</th></tr></thead><tbody>{filtered.map(c=><tr key={c.id}><td><strong>{c.name}</strong><small>#{c.id}</small></td><td><strong>{c.owner}</strong><small>{c.governorate}</small></td><td><span className="plan-pill">{planLabel(c.package)}</span></td><td><span className="usage-numbers">{c.subscribers.toLocaleString('en-US')} / {c.limit.toLocaleString('en-US')}</span><div className="progress"><div style={{width:`${usagePercent(c.subscribers,c.limit)}%`}}/></div></td><td>{c.towers} أبراج</td><td><span className={`status ${c.status}`}>{statusText[c.status]}</span></td><td dir="ltr">{c.expiry}</td><td><div className="kooma-company-action-controls"><button className="btn light small" onClick={()=>openCompany(c)}>التفاصيل <ChevronLeft size={13}/></button><CompanyActionMenu user={user} company={c} onSelect={kind=>onAction(c,kind)}/></div></td></tr>)}</tbody></table></div>
      <div className="company-mobile-list" aria-label="الشركات على شاشات الهاتف">
        {filtered.map(c=><article key={c.id} className="mobile-company-card">
          <div className="mobile-company-top">
            <div className="mobile-company-brand"><span className="mobile-company-avatar">{c.name.slice(0,1)}</span><div><strong>{c.name}</strong><small dir="ltr">#{c.id}</small></div></div>
            <span className={`status ${c.status}`}>{statusText[c.status]}</span>
          </div>
          <div className="mobile-company-keyline">
            <div><span>الباقة الحالية</span><strong>{planLabel(c.package)}</strong></div>
            <div><span>انتهاء الترخيص</span><strong dir="ltr">{c.expiry}</strong></div>
          </div>
          <div className="mobile-company-usage">
            <div><span>المشتركون</span><strong dir="ltr">{c.subscribers.toLocaleString('en-US')} / {c.limit.toLocaleString('en-US')}</strong></div>
            <div className="progress" role="progressbar" aria-label={`استخدام سعة المشتركين في ${c.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={usagePercent(c.subscribers,c.limit)}><div style={{width:`${usagePercent(c.subscribers,c.limit)}%`}}/></div>
          </div>
          <details className="mobile-company-more">
            <summary>بقية معلومات الشركة <ChevronLeft size={16}/></summary>
            <div className="mobile-company-facts">
              <div><span>المالك</span><strong>{c.owner}</strong></div>
              <div><span>المحافظة</span><strong>{c.governorate}</strong></div>
              <div><span>الأبراج</span><strong>{c.towers} أبراج</strong></div>
              <div><span>الهاتف</span><strong dir="ltr">{c.phone}</strong></div>
              <div><span>الحد الأقصى للأبراج</span><strong>{c.towerLimit}</strong></div>
              <div><span>حالة الاشتراك</span><strong>{statusText[c.subscriptionStatus]}</strong></div>
            </div>
          </details>
          <div className="kooma-company-action-controls mobile"><button type="button" className="btn blue mobile-company-action" onClick={()=>openCompany(c)}>عرض التفاصيل <ChevronLeft size={16}/></button><CompanyActionMenu user={user} company={c} onSelect={kind=>onAction(c,kind)}/></div>
        </article>)}
      </div>
      {filtered.length===0&&<div className="empty-state"><Search size={30}/><h3>ماكو شركات تطابق البحث</h3><p>غيّري الفلتر أو جرّبي كلمة ثانية.</p></div>}
      <div className="table-bottom" role="status"><span>عرض <strong>{filtered.length.toLocaleString('en-US')}</strong> من <strong>{companies.length.toLocaleString('en-US')}</strong> شركة (بيانات الخادم)</span>{(filter!=='all'||q.trim())&&<button type="button" className="clear-filters" onClick={()=>{setFilter('all');setQ('');onQueryChange('');}}>إعادة ضبط البحث والفلاتر</button>}</div>
    </article>
  </>;
}
