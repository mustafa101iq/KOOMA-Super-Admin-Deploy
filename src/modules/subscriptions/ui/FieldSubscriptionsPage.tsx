import {usagePercent} from '../../../core/display';
import {useMemo,useState} from 'react';
import {Building2, ChevronLeft, RadioTower, Server, Users} from 'lucide-react';
import {PageMasthead, DemoCallout, Stat, SearchBox, StatePill, Empty} from '../../../shared/ui/platformSections';
import {statusText} from '../../../shared/ui/Metric';
import {type Company,planLabel} from '../../../mocks/data';
export function FieldSubscriptionsPage({ companies, onCompany }: { companies: Company[]; onCompany: (c: Company) => void }) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const list = useMemo(() => companies.filter(c =>
    (status === 'all' || c.status === status) &&
    `${c.name} ${c.governorate} ${c.owner} ${c.id}`.toLowerCase().includes(query.trim().toLowerCase()),
  ), [companies, query, status]);
  const towers = companies.reduce((sum, c) => sum + c.towers, 0);
  const subscribers = companies.reduce((sum, c) => sum + c.subscribers, 0);
  const capacity = companies.reduce((sum,c)=>sum+c.limit,0);
  const occupancy = capacity>0 ? Math.min(100,Math.round(subscribers / capacity * 100)) : 0;
  return <>
    <PageMasthead dataSource="api" theme="field" icon={RadioTower} eyebrow="NETWORK / 02" title="الاشتراكات الميدانية" description="قراءة تشغيلية لسعة الشبكات وتوزيع المشتركين والأبراج المسجلة لدى شركات المنصة." metric={`${occupancy}%`} metricLabel="استعمال السعة المسجلة"/>
    <div className="v8-field-capacity" role="group" aria-label="نسبة استخدام السعة المسجلة"><div className="v8-field-capacity-copy"><strong>مؤشر السعة الإجمالية</strong><span>أعداد مسجلة من Platform API؛ لا تمثل اتصالاً حياً بالشبكة</span></div><div className="v8-field-capacity-track" role="progressbar" aria-label="السعة الإجمالية المستخدمة" aria-valuenow={occupancy} aria-valuemin={0} aria-valuemax={100}><span style={{width:`${occupancy}%`}}/></div><b>{occupancy}%</b></div>
    <div className="admin-stats-grid">
      <Stat icon={Building2} label="الشركات المسجلة" number={String(companies.length)} note="حسب Platform API"/>
      <Stat icon={RadioTower} label="الأبراج المسجلة" number={String(towers)} note="حسب Platform API"/>
      <Stat icon={Users} label="المشتركون المسجلون" number={subscribers.toLocaleString('en-US')} note="حسب Platform API"/>
      <Stat icon={Server} label="الاتصال الحي بالشبكة" number="غير مربوط" note="بانتظار MikroTik / Telemetry API"/>
    </div>
    <DemoCallout>أرقام الأبراج والمشتركين مأخوذة من Platform API. لا توجد حالياً مراقبة حقيقية لحالة اتصال الأبراج أو أجهزة MikroTik.</DemoCallout>
    <section className="panel admin-section-panel">
      <div className="admin-panel-bar"><div><h2>الاشتراكات حسب الشركة</h2><p>عرض سعة المشتركين ومعدل استخدام حدود الترخيص</p></div><div className="admin-toolbar"><SearchBox value={query} onChange={setQuery} placeholder="ابحثي عن شركة أو محافظة"/><select aria-label="فلتر حالة الشركة" value={status} onChange={e=>setStatus(e.target.value)}><option value="all">كل الحالات</option><option value="active">فعالة</option><option value="trial">تجريبية</option><option value="suspended">موقوفة إدارياً</option><option value="expired">منتهية</option><option value="cancelled">ملغية</option></select></div></div>
      <div className="admin-record-grid">
        {list.map(c => <article className="admin-record" key={c.id}>
          <div className="admin-record-head"><div><strong>{c.name}</strong><small>{c.governorate} · {c.owner}</small></div><StatePill kind={c.status} label={statusText[c.status]}/></div>
          <div className="admin-fact-grid"><div><span>الأبراج</span><strong>{c.towers}</strong></div><div><span>المشتركون</span><strong>{c.subscribers.toLocaleString('en-US')}</strong></div><div><span>باقة المنصة</span><strong dir="ltr">{planLabel(c.package)}</strong></div><div><span>انتهاء الترخيص</span><strong dir="ltr">{c.expiry}</strong></div></div>
          <div className="admin-capacity"><div><span>استخدام السعة <b className="capacity-percent">{c.limit>0 ? Math.round(100*c.subscribers/c.limit) : 0}%</b></span><strong dir="ltr">{c.subscribers.toLocaleString('en-US')} / {c.limit.toLocaleString('en-US')}</strong></div><div className="progress"><div style={{width: `${usagePercent(c.subscribers,c.limit)}%`}}/></div></div>
          <button className="btn light full" onClick={()=>onCompany(c)}>عرض ملف الشركة <ChevronLeft size={16}/></button>
        </article>)}
      </div>
      {list.length === 0 && <Empty/>}
    </section>
  </>;
}

/** Platform SaaS payments, not ISP collections from end subscribers. */
