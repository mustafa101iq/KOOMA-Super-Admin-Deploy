import { Building2, CheckCircle2, Clock3, CircleAlert, Wallet, Layers3, ArrowUpLeft, RefreshCw } from 'lucide-react';
import type { PlatformDashboard } from '../../../core/api/platform.types';
import { formatIqd } from '../../../core/money';
import { Metric } from '../../../shared/ui/Metric';

export function LiveDashboard({ data, onRefresh, onCompanies }: {
  data: PlatformDashboard; onRefresh: () => void; onCompanies: () => void;
}) {
  return <section className="kooma-live-dashboard" dir="rtl">
    <div className="kooma-plans-hero kooma-api-hero">
      <div className="kooma-plans-hero-copy">
        <span className="kooma-eyebrow"><CheckCircle2 size={16}/> بيانات متصلة بالمنصة</span>
        <h1>لوحة الإدارة <span>المركزية</span></h1>
        <p>مؤشرات محدثة من منصة KOOMA عبر واجهة Platform API، وليست من بيانات العرض.</p>
      </div>
      <button type="button" className="btn light" onClick={onRefresh}><RefreshCw size={16}/> تحديث البيانات</button>
    </div>
    <div className="kooma-plans-summary">
      <Metric label="إجمالي الشركات" value={String(data.tenants.total)} icon={Building2} foot="من قاعدة بيانات المنصة" chip="API"/>
      <Metric label="الشركات الفعالة إدارياً" value={String(data.tenants.active)} icon={CheckCircle2} tone="green" foot="حالة الشركة" chip="API"/>
      <Metric label="الشركات الموقوفة" value={String(data.tenants.suspended)} icon={CircleAlert} tone="red" foot="حالة الشركة" chip="API"/>
      <Metric label="الاشتراكات المنتهية" value={String(data.tenants.subscription_expired)} icon={Clock3} foot="حالة الاشتراك" chip="API"/>
      <Metric label="MRR التقديري" value={formatIqd(data.estimated_mrr)} icon={Wallet} tone="green" foot="اشتراكات مدفوعة فعالة وغير منتهية لشركات فعالة إدارياً؛ ليس تحصيلاً فعلياً" chip="API"/>
      <Metric label="شركات جديدة هذا الشهر" value={String(data.new_tenants_this_month)} icon={Building2} foot="من إحصائيات الخادم" chip="API"/>
      <Metric label="طلبات ترقية معلّقة" value={String(data.pending_upgrade_requests)} icon={Layers3} foot="طلبات تنتظر المراجعة" chip="API"/>
    </div>
    <div className="kooma-api-dashboard-grid">
      <article className="panel">
        <div className="panel-heading"><div><h2>الشركات المضافة مؤخراً</h2><p>من GET /dashboard</p></div><button type="button" className="btn light small" onClick={onCompanies}>عرض الشركات <ArrowUpLeft size={15}/></button></div>
        {data.recent_tenants.length === 0 ? <p className="kooma-api-empty">لا توجد شركات حديثة للعرض.</p> : <div className="kooma-api-recent">
          {data.recent_tenants.map(c => <div key={c.id} className="kooma-api-recent-row"><span className="kooma-api-initial">{c.name.slice(0,1)}</span><div><strong>{c.name}</strong><small>{c.plan_id} · {new Date(c.created_at).toLocaleDateString('ar-IQ')}</small></div></div>)}
        </div>}
      </article>
      <article className="panel">
        <div className="panel-heading"><div><h2>توزيع الشركات حسب الباقة</h2><p>الأرقام التي يرجعها الخادم مباشرة</p></div></div>
        <div className="kooma-api-recent">{data.plans_breakdown.length ? data.plans_breakdown.map(p => <div key={p.plan_id} className="kooma-api-plan-row"><span dir="ltr">{p.plan_id}</span><strong>{p.count} شركة</strong></div>) : <p className="kooma-api-empty">لا توجد بيانات توزيع.</p>}</div>
      </article>
    </div>
  </section>;
}
