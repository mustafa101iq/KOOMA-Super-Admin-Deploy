import {usagePercent} from '../../../core/display';
import {useMemo,useState} from 'react';
import {Building2, CalendarClock, ChevronLeft, Gauge, Info, RadioTower, Search, Server, Users, X} from 'lucide-react';
import {statusText} from '../../../shared/ui/Metric';
import {SectionHero,StatTile} from '../../../shared/ui/SectionHero';
import {initial,knownPlace,licenseHint,usageTone} from '../../../shared/ui/companyDisplay';
import {type Company,planLabel} from '../../../mocks/data';

type Filter = 'all' | Company['status'];
const filters: {value: Filter; label: string}[] = [
  {value: 'all', label: 'الكل'},
  {value: 'active', label: 'فعالة'},
  {value: 'trial', label: 'تجريبية'},
  {value: 'suspended', label: 'موقوفة'},
  {value: 'expired', label: 'منتهية'},
  {value: 'cancelled', label: 'ملغية'},
];
type Sort = 'usage' | 'subscribers' | 'name';

export function FieldSubscriptionsPage({ companies, onCompany }: { companies: Company[]; onCompany: (c: Company) => void }) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<Filter>('all');
  const [sort, setSort] = useState<Sort>('usage');
  const [nearOnly, setNearOnly] = useState(false);

  const counts = useMemo(() => {
    const c: Record<Filter, number> = {all: companies.length, active: 0, trial: 0, suspended: 0, expired: 0, cancelled: 0};
    companies.forEach(x => { c[x.status] += 1; });
    return c;
  }, [companies]);
  const list = useMemo(() => {
    const rows = companies.filter(c =>
      (status === 'all' || c.status === status) &&
      (!nearOnly || usagePercent(c.subscribers, c.limit) >= 90) &&
      `${c.name} ${c.governorate} ${c.owner} ${c.id}`.toLowerCase().includes(query.trim().toLowerCase()),
    );
    const byUsage = (c: Company) => c.limit > 0 ? c.subscribers / c.limit : 0;
    return [...rows].sort((a, b) =>
      sort === 'name' ? a.name.localeCompare(b.name, 'ar') :
      sort === 'subscribers' ? b.subscribers - a.subscribers :
      byUsage(b) - byUsage(a));
  }, [companies, query, status, sort, nearOnly]);

  const towers = companies.reduce((sum, c) => sum + c.towers, 0);
  const towerLimit = companies.reduce((sum, c) => sum + c.towerLimit, 0);
  const subscribers = companies.reduce((sum, c) => sum + c.subscribers, 0);
  const capacity = companies.reduce((sum, c) => sum + c.limit, 0);
  const occupancy = capacity > 0 ? Math.min(100, Math.round(subscribers / capacity * 100)) : 0;
  const nearFull = companies.filter(c => usagePercent(c.subscribers, c.limit) >= 90).length;
  const avgPerTower = towers > 0 ? Math.round(subscribers / towers) : 0;
  const hasFilters = status !== 'all' || query.trim() !== '' || nearOnly;
  const reset = () => { setStatus('all'); setQuery(''); setNearOnly(false); };

  return <section className="sx-page" dir="rtl">
    <SectionHero
      kicker="الشبكة الميدانية · أرقام مسجلة"
      title="الاشتراكات" accent="الميدانية"
      description="قراءة تشغيلية لسعة الشبكات: كم مشترك وبرج لدى كل شركة، وكم بقي من حدود ترخيصها."
      actions={<span className="sx-hero-note"><Info size={15} aria-hidden="true"/> أعداد مسجلة من Platform API، وليست اتصالاً حياً بالشبكة.</span>}
      meter={{icon:Gauge,label:'استعمال السعة الإجمالية',value:`${subscribers.toLocaleString('en-US')} / ${capacity.toLocaleString('en-US')}`,caption:'مجموع المشتركين مقابل حدود باقات كل الشركات',percent:occupancy,
        facts:[{label:'الأبراج المسجلة',value:towers.toLocaleString('en-US'),sub:`/ ${towerLimit.toLocaleString('en-US')}`},{label:'متوسط المشتركين لكل برج',value:avgPerTower.toLocaleString('en-US')}]}}
    />

    <div className="sx-tiles">
      <StatTile icon={Building2} tone="blue" label="الشركات المسجلة" value={companies.length} hint="حسب Platform API"/>
      <StatTile icon={RadioTower} tone="mint" label="الأبراج المسجلة" value={towers} hint={`${usagePercent(towers,towerLimit)}% من الحد المسموح`} share={usagePercent(towers,towerLimit)}/>
      <StatTile icon={Users} tone="amber" label="شركات قرب الحد" value={nearFull} hint="استخدام 90% أو أكثر — اضغطي للتصفية" share={companies.length?Math.round(nearFull/companies.length*100):0} active={nearOnly} onClick={()=>setNearOnly(v=>!v)}/>
      <StatTile icon={Server} tone="rose" label="الاتصال الحي بالشبكة" value="غير مربوط" hint="بانتظار MikroTik / Telemetry API"/>
    </div>

    <article className="sx-panel">
      <div className="sx-panel-head">
        <div><h2>الاشتراكات حسب الشركة</h2><p>{sort==='usage'?'مرتبة حسب نسبة استخدام السعة؛ الأعلى أولاً.':sort==='subscribers'?'مرتبة حسب عدد المشتركين؛ الأكثر أولاً.':'مرتبة أبجدياً حسب اسم الشركة.'}</p></div>
        <label className="sx-sort"><span>ترتيب حسب</span><select value={sort} onChange={e=>setSort(e.target.value as Sort)} aria-label="ترتيب القائمة"><option value="usage">نسبة الاستخدام</option><option value="subscribers">عدد المشتركين</option><option value="name">اسم الشركة</option></select></label>
      </div>
      <div className="sx-toolbar">
        <label className="sx-search">
          <Search size={17} aria-hidden="true"/>
          <input aria-label="ابحثي عن شركة" placeholder="ابحثي عن شركة، مالك أو محافظة" value={query} onChange={e=>setQuery(e.target.value)}/>
          {query&&<button type="button" className="sx-search-clear" aria-label="مسح البحث" onClick={()=>setQuery('')}><X size={15}/></button>}
        </label>
        <div className="sx-segments" role="group" aria-label="تصفية حسب الحالة">
          {filters.map(f=><button key={f.value} type="button" aria-pressed={status===f.value} className={status===f.value?'is-active':''} onClick={()=>setStatus(f.value)}>
            {f.label}<span className="sx-count">{counts[f.value].toLocaleString('en-US')}</span>
          </button>)}
        </div>
      </div>

      {list.length>0&&<ul className="sx-rows">
        {list.map((c,i)=>{const pct=usagePercent(c.subscribers,c.limit);const towerPct=usagePercent(c.towers,c.towerLimit);const hint=licenseHint(c.expiry);const place=knownPlace(c);return <li key={c.id} className="sx-row">
          <span className="sx-rank" aria-hidden="true">{String(i+1).padStart(2,'0')}</span>
          <button type="button" className="sx-company sx-row-company" onClick={()=>onCompany(c)}>
            <span className="sx-avatar" aria-hidden="true">{initial(c.name)}</span>
            <span><strong>{c.name}</strong><small>{c.owner}{place&&` · ${place}`} · {planLabel(c.package)}</small></span>
          </button>
          <div className={`sx-usage sx-row-usage tone-${usageTone(pct)}`}>
            <div className="sx-usage-top"><span><Users size={12} aria-hidden="true"/> المشتركون <span dir="ltr">{c.subscribers.toLocaleString('en-US')} / {c.limit.toLocaleString('en-US')}</span></span><b>{pct}%</b></div>
            <div className="sx-bar" role="progressbar" aria-label={`استخدام سعة المشتركين في ${c.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><span style={{width:`${pct}%`}}/></div>
          </div>
          <div className={`sx-usage compact sx-row-towers tone-${usageTone(towerPct)}`}>
            <div className="sx-usage-top"><span><RadioTower size={12} aria-hidden="true"/> <span dir="ltr">{c.towers} / {c.towerLimit}</span></span></div>
            <div className="sx-bar" aria-hidden="true"><span style={{width:`${towerPct}%`}}/></div>
          </div>
          <div className="sx-row-license"><span className="sx-date" dir="ltr"><CalendarClock size={12} aria-hidden="true"/> {c.expiry||'—'}</span>{hint&&<small className={`sx-hint tone-${hint.tone}`}>{hint.text}</small>}</div>
          <span className={`status ${c.status} sx-row-status`}>{statusText[c.status]}</span>
          <button type="button" className="sx-link-btn sx-row-open" onClick={()=>onCompany(c)} aria-label={`عرض ملف ${c.name}`}>الملف <ChevronLeft size={14} aria-hidden="true"/></button>
        </li>;})}
      </ul>}

      {list.length===0&&<div className="sx-empty">
        <span className="sx-empty-icon" aria-hidden="true"><Search size={22}/></span>
        <h3>{companies.length===0?'لا توجد شركات مسجلة بعد':'لا توجد شركات تطابق البحث'}</h3>
        <p>{companies.length===0?'ستظهر الشركات هنا بعد تسجيلها.':'غيّري كلمة البحث أو اختاري حالة أخرى.'}</p>
        {hasFilters&&<button type="button" className="sx-link-btn" onClick={reset}>إعادة ضبط البحث والفلاتر</button>}
      </div>}

      <div className="sx-footer" role="status">
        <span>عرض <strong>{list.length.toLocaleString('en-US')}</strong> من <strong>{companies.length.toLocaleString('en-US')}</strong> شركة</span>
        {hasFilters&&list.length>0?<button type="button" className="sx-text-btn" onClick={reset}>إعادة ضبط البحث والفلاتر</button>:<span>لا توجد حالياً مراقبة حية لاتصال الأبراج أو أجهزة MikroTik.</span>}
      </div>
    </article>
  </section>;
}

/** Platform SaaS payments, not ISP collections from end subscribers. */
