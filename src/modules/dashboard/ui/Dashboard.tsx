import { useState } from 'react';
import { ArrowUpRight, BadgeCheck, Building2, CheckCircle2, ChevronLeft, CircleAlert, Clock3, CreditCard, Download, LayoutDashboard, MessageSquare, Plus, RadioTower, Server, Users, Wallet } from 'lucide-react';
import type { Company } from '../../../mocks/data';
import {revenueMonths,planLabel,getDemoMrr} from '../../../mocks/data';
import {formatMoney as money,formatCount,formatNumber} from '../../../shared/format/index';
import {Metric,statusText} from '../../../shared/ui/Metric';
function RevenueChart() {
  const max = Math.max(...revenueMonths.map(m => m.total));
  return <article className="panel chart-panel">
    <div className="panel-heading"><div><h2>مخطط نمو الإيرادات وتوسع الشركات</h2><p>توزيع مخطط إيرادات افتراضي بالدينار العراقي خلال 6 أشهر — غير متصل بالـAPI</p></div></div>
    <div className="chart-legend"><span><i className="legend-dot business"/>Business</span><span><i className="legend-dot pro"/>Pro</span><span><i className="legend-dot start"/>Start</span></div>
    <div className="chart-well"><div className="chart-bars">{revenueMonths.map(month => <div className="bar-column" key={month.label}>
      <div className="stack-wrap" style={{height:`${Math.round(month.total / max * 100)}%`}} title={`${month.label}: ${money(month.total)}`}>
        <div className="stack business" style={{height:`${month.business * 100}%`}}/>
        <div className="stack pro" style={{height:`${month.pro * 100}%`}}/>
        <div className="stack start" style={{height:`${month.start * 100}%`}}/>
      </div>
      <span className="bar-label">{month.label}</span><strong className="bar-sum">{formatNumber(month.total/1000000,{maxFractionDigits:2})} م</strong>
    </div>)}</div></div>
    <div className="mini-stats">
      <div><span>العملة الرسمية</span><strong>IQD</strong><small>كل المبالغ بالدينار العراقي</small></div>
      <div><span>مصدر الإحصائيات</span><strong className="green-text">Demo</strong><small>بانتظار GET /platform/dashboard</small></div>
      <div><span>خطط KOOMA</span><strong className="blue-text">3 باقات</strong><small>Start · Pro · Business</small></div>
    </div>
  </article>;
}

function ExpiringPanel({ companies, openCompany, goCompanies }: { companies: Company[]; openCompany: (c: Company) => void; goCompanies: () => void }) {
  const list = [...companies].sort((a,b)=>a.expiry.localeCompare(b.expiry)).slice(0,3);
  return <article className="panel expiring-panel">
    <div className="panel-heading"><div><h2><span className="red-dot"/> أقرب تواريخ انتهاء التراخيص</h2><p>أقرب مواعيد انتهاء الترخيص حسب بيانات العرض</p></div><span className="small-red-tag">أقرب 3 تواريخ (تجريبي)</span></div>
    <div className="expiry-list">{list.map((c,i)=><div className="expiry-item" key={c.id}>
      <div className="expiry-company"><span className="avatar-small">{c.name.slice(0,1)}</span><div><strong>{c.name}</strong><small>المالك: {c.owner} ({c.governorate})</small></div><span className={`expiry-remaining ${i===0?'critical':''}`}>{c.expiry}</span></div>
      <div className="expiry-actions"><span>باقة {planLabel(c.package)} · {c.towers} أبراج</span><div><button type="button" className="btn tiny ghost-green" onClick={()=>window.alert('بيانات اتصال واتساب تُفعّل بعد ربط خدمة الإشعارات.')}>واتساب <MessageSquare size={13}/></button><button type="button" className="btn tiny blue" onClick={()=>openCompany(c)}>ملف الشركة</button></div></div>
    </div>)}</div>
    <button className="text-link" onClick={goCompanies}>إدارة جميع الشركات <ChevronLeft size={15}/></button>
  </article>;
}

function Activities() {
  const items = [
    { icon: CheckCircle2, tone: 'green', title: 'استلام دفعة ترخيص سحابي', caption: 'قامت شبكة الرشيد بدفع 350,000 د.ع عبر زين كاش (باقة Pro).', time: 'قبل 4 دقائق' },
    { icon: ArrowUpRight, tone: 'blue', title: 'ترقية باقة الترخيص', caption: 'ترقية برج السلام من Start إلى Pro.', time: 'قبل 19 دقيقة' },
    { icon: Building2, tone: 'blue', title: 'تفعيل حساب ISP جديد', caption: 'اكتمال الربط الأولي لشركة أفق بغداد.', time: 'قبل 42 دقيقة' },
    { icon: CircleAlert, tone: 'red', title: 'تعليق اشتراك تلقائي', caption: 'تم تعليق شركة بسبب انتهاء المهلة التجريبية.', time: 'قبل ساعة' },
  ] as const;
  return <article className="panel activity-panel"><div className="panel-heading"><div><h2>سجل النشاطات الأخيرة (تجريبي)</h2><p>آخر الإجراءات على مستوى المنصة — بيانات عرض</p></div><span className="demo-activity-label">بيانات تجريبية</span></div>
    <div className="activity-list">{items.map(item=><div className="activity-item" key={item.title}><div className={`activity-dot ${item.tone}`}/><div><strong>{item.title}</strong><small>{item.caption}</small></div><span className="time">{item.time}</span></div>)}</div>
  </article>;
}

function RecentCompanies({ companies, openCompany, goCompanies }: {companies: Company[];openCompany:(c:Company)=>void;goCompanies:()=>void}) {
  return <article className="panel recent-panel"><div className="panel-heading"><div><h2>الشركات المنضمة حديثاً للمنظومة</h2><p>آخر حسابات الشركات المسجلة في النظام — بيانات عرض</p></div><button className="btn light small" onClick={goCompanies}>سجل الشركات</button></div>
    <div className="table-scroll"><table className="data-table"><thead><tr><th>الشركة والمالك</th><th>المحافظة</th><th>الباقة</th><th>الحالة</th><th>إجراءات</th></tr></thead><tbody>{companies.slice(0,4).map(c=><tr key={c.id}><td><strong>{c.name}</strong><small>{c.owner}</small></td><td>{c.governorate}</td><td><span className="plan-link">{planLabel(c.package)}</span></td><td><span className={`status ${c.status}`}>{statusText[c.status]}</span></td><td><button className="icon-btn" aria-label={`تفاصيل ${c.name}`} onClick={()=>openCompany(c)}><ArrowUpRight size={17}/></button></td></tr>)}</tbody></table></div>
    <div className="recent-companies-mobile">{companies.slice(0,4).map(c=><button key={c.id} type="button" className="recent-company-item" onClick={()=>openCompany(c)}>
      <span className="recent-company-avatar" aria-hidden="true">{c.name.slice(0,1)}</span>
      <span className="recent-company-main"><strong>{c.name}</strong><small>{planLabel(c.package)} · {c.governorate}</small></span>
      <span className={`status ${c.status}`}>{statusText[c.status]}</span>
      <ChevronLeft size={16} className="recent-company-arrow"/>
    </button>)}</div>
  </article>;
}

export function Dashboard({ companies, onNew, openCompany, goCompanies, onInfo }: { companies:Company[]; onNew:()=>void;openCompany:(c:Company)=>void;goCompanies:()=>void;onInfo:(text:string)=>void }) {
  const [period,setPeriod]=useState('هذا الشهر');
  const active=companies.filter(c=>c.tenantStatus==='active'&&c.subscriptionStatus==='active').length;
  const trial=companies.filter(c=>c.subscriptionStatus==='trial').length;
  const paused=companies.filter(c=>c.tenantStatus==='suspended').length;
  const subscribers=companies.reduce((sum,c)=>sum+c.subscribers,0);
  const towers=companies.reduce((sum,c)=>sum+c.towers,0);
  return <>
    <section className="welcome panel"><div className="welcome-copy"><div className="eyebrow"><BadgeCheck size={15}/> عرض بيانات متوافقة مع عقود KOOMA Platform <span className="online-tag">● نسخة Demo</span></div><h1 className="kooma-page-heading"><span className="kooma-heading-icon" aria-hidden="true"><LayoutDashboard size={25} strokeWidth={1.9}/></span><span>نظرة عامة على المنظومة والعمليات</span></h1><p>متابعة أداء منظومة KOOMA، تراخيص الشركات المزودة، الإيراد الشهري المتكرر، واستقرار شبكة الأبراج والمشتركين الميدانيين في عموم العراق.</p></div>
      <div className="kooma-control-visual v82-control-visual" aria-label="ملخص الشركات التجريبية">
        <div className="v82-overview-console">
          <div className="v82-overview-top"><span>KOOMA / OVERVIEW</span><span className="v82-data-pulse"/></div>
          <small>الشركات في عينة العرض</small>
          <strong>{formatCount(companies.length)}<span> ISP</span></strong>
          <div className="v82-overview-rule" aria-hidden="true"><span/><span/><span/><span/><span/><span/><span/><span/></div>
          <div className="v82-overview-foot"><span>PLATFORM PREVIEW</span><span>01 / 03</span></div>
        </div>
      </div>
      <div className="welcome-tools"><div className="segmented">{['هذا الشهر','آخر 30 يوم','الربع الحالي'].map(p=><button key={p} className={period===p?'active':''} onClick={()=>setPeriod(p)}>{p}</button>)}</div><div className="welcome-btns"><button className="btn light" onClick={()=>onInfo('التقرير التنفيذي يحتاج API إحصائيات حقيقية. حالياً كل الأرقام تجريبية.')}><Download size={15}/> تقرير تنفيذي</button><button className="btn blue" onClick={onNew}><Plus size={16}/> تسجيل شركة جديدة</button></div></div>
    </section>
    <div className="metrics-grid">
      <Metric label="إجمالي الشركات المسجلة" value={String(companies.length)} icon={Building2} foot="ضمن عينة المعاينة فقط" chip="بيانات تجريبية"/>
      <Metric label="الشركات الفعالة" value={String(active)} icon={CheckCircle2} tone="green" foot="حالة الشبكة والاشتراك فعالة" chip="عينة تجريبية"/>
      <Metric label="الشركات التجريبية (Trial)" value={String(trial)} icon={Clock3} tone="gray" foot="status = trial" chip="عينة تجريبية"/>
      <Metric label="الشركات الموقوفة" value={String(paused)} icon={CircleAlert} tone="red" foot="tenant.status = suspended" chip="عينة تجريبية"/>
      <Metric label="المشتركون عبر المنظومة" value={formatCount(subscribers)} icon={Users} foot="مجموع مشتركي العينة" chip="بيانات تجريبية"/>
      <Metric label="الأبراج المسجلة" value={String(towers)} icon={RadioTower} tone="gray" foot="بدون ادعاء اتصال MikroTik فعلي" chip="عينة تجريبية"/>
      <Metric label="الإيراد الشهري المتكرر (MRR)" value={money(getDemoMrr(companies))} icon={Wallet} tone="green" foot="تقدير الاشتراكات الفعالة في العينة" chip="ليس تحصيلاً حقيقياً"/>
      <Metric label="طلبات الترقية" value="—" icon={CreditCard} foot="تُجلب لاحقاً من API طلبات الترقية" chip="غير مربوط"/>
    </div>
    <div className="dashboard-grid"><RevenueChart/><ExpiringPanel companies={companies} openCompany={openCompany} goCompanies={goCompanies}/><RecentCompanies companies={companies} openCompany={openCompany} goCompanies={goCompanies}/><Activities/></div>
    <div className="infrastructure panel"><div className="infra-icon"><Server size={20}/></div><div><strong>مراقبة البنية التحتية (غير مربوطة بعد)</strong><small>مؤشرات اتصال تجريبية من التصميم المرجعي؛ الربط الحي بحاجة إلى تكامل الخدمة الفعلية.</small></div><span className="metric-chip gray">بيانات المراقبة غير متوفرة</span><button className="btn light small" onClick={()=>onInfo('قائمة مراقبة البنية التحتية تتطلب Health Metrics وAPI مراقبة مُوثقين من التيم.')}>تقرير البنية التحتية</button></div>
  </>;
}
