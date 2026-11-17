import type {PlatformUser} from '../../../core/api/api.types';
import {hasPermission} from '../../../core/auth/permissions';
import {usagePercent} from '../../../core/display';
import {useEffect,useMemo,useState} from 'react';
import {Building2,CalendarClock,CheckCircle2,ChevronLeft,CircleAlert,Clock3,MapPin,Plus,RadioTower,Search,Users,X} from 'lucide-react';
import type {Company,Status} from '../models/company.response';
import {planLabel} from '../../../mocks/data';
import {statusText} from '../../../shared/ui/Metric';
import {SectionHero,StatTile} from '../../../shared/ui/SectionHero';
import {initial,knownPlace,licenseHint,shortId,usageTone} from '../../../shared/ui/companyDisplay';
import {CompanyActionMenu,type CompanyActionKind} from './CompanyAdminAccess';

type Filter = 'all' | Status;
const filters: {value: Filter; label: string}[] = [
  {value: 'all', label: 'الكل'},
  {value: 'active', label: 'فعالة'},
  {value: 'trial', label: 'تجريبية'},
  {value: 'suspended', label: 'موقوفة'},
  {value: 'expired', label: 'منتهية'},
  {value: 'cancelled', label: 'ملغية'},
];

export function Companies({ user,companies,onNew,openCompany,onAction,globalQuery,onQueryChange }: {user:PlatformUser;globalQuery:string;onQueryChange:(value:string)=>void;companies:Company[];onNew:()=>void;openCompany:(c:Company)=>void;onAction:(c:Company,action:CompanyActionKind)=>void}) {
  const [filter,setFilter]=useState<Filter>('all');
  const [q,setQ]=useState(globalQuery);
  useEffect(()=>{setQ(globalQuery);},[globalQuery]);
  const setQuery=(value:string)=>{setQ(value);onQueryChange(value);};

  const counts=useMemo(()=>{
    const c:Record<Filter,number>={all:companies.length,active:0,trial:0,suspended:0,expired:0,cancelled:0};
    companies.forEach(x=>{c[x.status]+=1;});
    return c;
  },[companies]);
  const filtered=useMemo(()=>companies.filter(c=>(filter==='all'||c.status===filter)&&(`${c.name} ${c.slug} ${c.phone} ${c.ownerPhone} ${c.ownerUsername} ${c.owner} ${c.id} ${c.governorate}`.toLocaleLowerCase().includes(q.trim().toLocaleLowerCase()))),[companies,filter,q]);
  const totals=useMemo(()=>({
    subscribers: companies.reduce((s,c)=>s+c.subscribers,0),
    capacity: companies.reduce((s,c)=>s+c.limit,0),
    towers: companies.reduce((s,c)=>s+c.towers,0),
    towerLimit: companies.reduce((s,c)=>s+c.towerLimit,0),
    expiringSoon: companies.filter(c=>{const h=licenseHint(c.expiry);return h?.tone==='warn';}).length,
  }),[companies]);
  const hasFilters=filter!=='all'||q.trim()!=='';
  const reset=()=>{setFilter('all');setQuery('');};
  const share=(n:number)=>companies.length?Math.round(n/companies.length*100):0;
  const toggle=(key:Filter)=>setFilter(filter===key?'all':key);

  return <section className="sx-page" dir="rtl">
    <SectionHero
      kicker="دليل الشركات · Platform API"
      title="الشركات" accent="والأبراج"
      description="كل مزودي خدمة الإنترنت المسجلين في KOOMA: الحالة، الباقة، سعة المشتركين والأبراج، وموعد انتهاء الترخيص."
      actions={<>
        {hasPermission(user,'manageTenants')&&<button type="button" className="sx-btn sx-btn-primary" onClick={onNew}><Plus size={17} aria-hidden="true"/> إضافة شركة جديدة</button>}
        {hasFilters&&<button type="button" className="sx-btn sx-btn-ghost" onClick={reset}><X size={16} aria-hidden="true"/> إلغاء الفلاتر</button>}
      </>}
      meter={{icon:Users,label:'سعة المشتركين المستخدمة',value:totals.subscribers.toLocaleString('en-US'),caption:`من سعة إجمالية ${totals.capacity.toLocaleString('en-US')} مشترك حسب الباقات`,percent:usagePercent(totals.subscribers,totals.capacity),
        facts:[{label:'الأبراج المسجلة',value:totals.towers.toLocaleString('en-US'),sub:`/ ${totals.towerLimit.toLocaleString('en-US')}`},{label:'تراخيص تنتهي خلال 14 يوم',value:totals.expiringSoon.toLocaleString('en-US')}]}}
    />

    <div className="sx-tiles" role="group" aria-label="تصفية الشركات حسب الحالة">
      <StatTile icon={Building2} tone="blue" label="إجمالي الشركات" value={counts.all} hint="كل الحسابات المسجّلة" share={100} active={false} onClick={()=>setFilter('all')}/>
      <StatTile icon={CheckCircle2} tone="mint" label="شركات فعّالة" value={counts.active} hint={`${share(counts.active)}% من الشركات`} share={share(counts.active)} active={filter==='active'} onClick={()=>toggle('active')}/>
      <StatTile icon={Clock3} tone="amber" label="فترة تجريبية" value={counts.trial} hint={`${share(counts.trial)}% من الشركات`} share={share(counts.trial)} active={filter==='trial'} onClick={()=>toggle('trial')}/>
      <StatTile icon={CircleAlert} tone="rose" label="شركات موقوفة" value={counts.suspended} hint={`${share(counts.suspended)}% من الشركات`} share={share(counts.suspended)} active={filter==='suspended'} onClick={()=>toggle('suspended')}/>
    </div>

    <article className="sx-panel">
      <div className="sx-panel-head">
        <div><h2>قائمة الشركات</h2><p>اضغطي على اسم الشركة لفتح ملفها، أو صفّي حسب الحالة.</p></div>
      </div>
      <div className="sx-toolbar">
        <label className="sx-search">
          <Search size={17} aria-hidden="true"/>
          <input aria-label="ابحث عن شركة" placeholder="ابحث بالاسم، المالك، الهاتف، المحافظة أو الكود" value={q} onChange={e=>setQuery(e.target.value)}/>
          {q&&<button type="button" className="sx-search-clear" aria-label="مسح البحث" onClick={()=>setQuery('')}><X size={15}/></button>}
        </label>
        <div className="sx-segments" role="group" aria-label="تصفية حسب الحالة">
          {filters.map(f=><button key={f.value} type="button" aria-pressed={filter===f.value} className={filter===f.value?'is-active':''} onClick={()=>setFilter(f.value)}>
            {f.label}<span className="sx-count">{counts[f.value].toLocaleString('en-US')}</span>
          </button>)}
        </div>
      </div>

      {filtered.length>0&&<div className="sx-table-wrap">
        <table className="sx-table">
          <thead><tr><th>الشركة والمالك</th><th>الباقة</th><th>المشتركون</th><th>الأبراج</th><th>الحالة</th><th>الترخيص</th><th><span className="sx-sr">الإجراءات</span></th></tr></thead>
          <tbody>{filtered.map(c=>{const pct=usagePercent(c.subscribers,c.limit);const towerPct=usagePercent(c.towers,c.towerLimit);const hint=licenseHint(c.expiry);const place=knownPlace(c);return <tr key={c.id}>
            <td><button type="button" className="sx-company" onClick={()=>openCompany(c)} title={`#${c.id}`}><span className="sx-avatar" aria-hidden="true">{initial(c.name)}</span><span><strong>{c.name}</strong><small className="sx-sub">{c.owner}{place&&<><span aria-hidden="true">·</span><MapPin size={11} aria-hidden="true"/>{place}</>}<span aria-hidden="true">·</span><span dir="ltr">#{shortId(c.id)}</span></small></span></button></td>
            <td><span className="sx-plan">{planLabel(c.package)}</span></td>
            <td><div className={`sx-usage tone-${usageTone(pct)}`}><div className="sx-usage-top"><span dir="ltr">{c.subscribers.toLocaleString('en-US')} / {c.limit.toLocaleString('en-US')}</span><b>{pct}%</b></div><div className="sx-bar" role="progressbar" aria-label={`استخدام سعة المشتركين في ${c.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><span style={{width:`${pct}%`}}/></div></div></td>
            <td><div className={`sx-usage compact tone-${usageTone(towerPct)}`}><div className="sx-usage-top"><span dir="ltr">{c.towers} / {c.towerLimit}</span></div><div className="sx-bar" aria-hidden="true"><span style={{width:`${towerPct}%`}}/></div></div></td>
            <td><span className={`status ${c.status}`}>{statusText[c.status]}</span></td>
            <td><span className="sx-date" dir="ltr">{c.expiry||'—'}</span>{hint&&<small className={`sx-hint tone-${hint.tone}`}>{hint.text}</small>}</td>
            <td><div className="kooma-company-action-controls sx-actions"><button type="button" className="sx-link-btn" onClick={()=>openCompany(c)}>التفاصيل <ChevronLeft size={14} aria-hidden="true"/></button><CompanyActionMenu user={user} company={c} onSelect={kind=>onAction(c,kind)}/></div></td>
          </tr>;})}</tbody>
        </table>
      </div>}

      {filtered.length>0&&<div className="sx-cards" aria-label="الشركات على شاشات الهاتف">
        {filtered.map(c=>{const pct=usagePercent(c.subscribers,c.limit);const hint=licenseHint(c.expiry);const place=knownPlace(c);return <article key={c.id} className="sx-card">
          <div className="sx-card-top">
            <button type="button" className="sx-company" onClick={()=>openCompany(c)}><span className="sx-avatar" aria-hidden="true">{initial(c.name)}</span><span><strong>{c.name}</strong><small>{c.owner}{place&&` · ${place}`}</small></span></button>
            <span className={`status ${c.status}`}>{statusText[c.status]}</span>
          </div>
          <div className="sx-card-facts">
            <div><span>الباقة</span><strong>{planLabel(c.package)}</strong></div>
            <div><span><RadioTower size={12} aria-hidden="true"/> الأبراج</span><strong dir="ltr">{c.towers} / {c.towerLimit}</strong></div>
            <div><span><CalendarClock size={12} aria-hidden="true"/> الترخيص</span><strong dir="ltr">{c.expiry||'—'}</strong>{hint&&<small className={`sx-hint tone-${hint.tone}`}>{hint.text}</small>}</div>
          </div>
          <div className={`sx-usage tone-${usageTone(pct)}`}><div className="sx-usage-top"><span><Users size={12} aria-hidden="true"/> المشتركون <span dir="ltr">{c.subscribers.toLocaleString('en-US')} / {c.limit.toLocaleString('en-US')}</span></span><b>{pct}%</b></div><div className="sx-bar" role="progressbar" aria-label={`استخدام سعة المشتركين في ${c.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><span style={{width:`${pct}%`}}/></div></div>
          <div className="kooma-company-action-controls sx-card-actions"><button type="button" className="sx-btn sx-btn-dark" onClick={()=>openCompany(c)}>عرض التفاصيل <ChevronLeft size={16} aria-hidden="true"/></button><CompanyActionMenu user={user} company={c} onSelect={kind=>onAction(c,kind)}/></div>
        </article>;})}
      </div>}

      {filtered.length===0&&<div className="sx-empty">
        <span className="sx-empty-icon" aria-hidden="true"><Search size={22}/></span>
        <h3>{companies.length===0?'لا توجد شركات مسجلة بعد':'لا توجد شركات تطابق البحث'}</h3>
        <p>{companies.length===0?'أضيفي أول شركة لتظهر هنا.':'غيّري كلمة البحث أو اختاري حالة أخرى.'}</p>
        {hasFilters&&<button type="button" className="sx-link-btn" onClick={reset}>إعادة ضبط البحث والفلاتر</button>}
      </div>}

      <div className="sx-footer" role="status">
        <span>عرض <strong>{filtered.length.toLocaleString('en-US')}</strong> من <strong>{companies.length.toLocaleString('en-US')}</strong> شركة</span>
        {hasFilters&&filtered.length>0&&<button type="button" className="sx-text-btn" onClick={reset}>إعادة ضبط البحث والفلاتر</button>}
      </div>
    </article>
  </section>;
}
