import {
  Activity,
  ArrowUpLeft,
  Building2,
  CheckCircle2,
  CircleAlert,
  Clock3,
  Layers3,
  RefreshCw,
  Sparkles,
  Wallet,
} from 'lucide-react';
import type { PlatformDashboard } from '../../../core/api/api.types';
import { Money, formatDate } from '../../../shared/format/index';
import { TenantGrowthPanel } from './TenantGrowthPanel';
import { ActionItemsPanel } from './ActionItemsPanel';
import type { ActionInputs, ActionPage } from '../models/actionItems';

function formatPlanName(planId: string) {
  if (!planId) return 'غير محدد';
  return planId.replace(/[_-]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

function formatJoinedAt(iso: string) {
  // Central formatter: Latin digits, YYYY-MM-DD (ar-IQ produced Arabic-Indic digits).
  return formatDate(iso, iso || '—');
}

function HealthRing({ percent }: { percent: number }) {
  const clamped = Math.max(0, Math.min(100, percent));
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="home-health-ring" aria-hidden="true">
      <svg viewBox="0 0 140 140">
        <circle className="home-health-track" cx="70" cy="70" r={radius} />
        <circle
          className="home-health-progress"
          cx="70"
          cy="70"
          r={radius}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="home-health-center">
        <strong>{clamped}%</strong>
        <span>فعّالة</span>
      </div>
    </div>
  );
}

export function LiveDashboard({
  data,
  onRefresh,
  onCompanies,
  token,
  companies = [],
  onNavigate,
}: {
  data: PlatformDashboard;
  onRefresh: () => void;
  onCompanies: () => void;
  /** When present, the "يحتاج إجراء" and growth cards are shown. */
  token?: string;
  companies?: ActionInputs['companies'];
  onNavigate?: (page: ActionPage) => void;
}) {
  const total = data.tenants.total || 0;
  const active = data.tenants.active || 0;
  const suspended = data.tenants.suspended || 0;
  const expired = data.tenants.subscription_expired || 0;
  const activeRate = total > 0 ? Math.round((active / total) * 100) : 0;
  const planMax = Math.max(1, ...data.plans_breakdown.map(p => p.count));

  const kpis = [
    {
      key: 'total',
      label: 'إجمالي الشركات',
      value: String(total),
      hint: 'كل الحسابات المسجّلة',
      icon: Building2,
      tone: 'ink',
    },
    {
      key: 'active',
      label: 'شركات فعّالة',
      value: String(active),
      hint: 'حالة إدارية نشطة',
      icon: CheckCircle2,
      tone: 'mint',
    },
    {
      key: 'suspended',
      label: 'شركات موقوفة',
      value: String(suspended),
      hint: 'موقوفة إدارياً',
      icon: CircleAlert,
      tone: 'amber',
    },
    {
      key: 'expired',
      label: 'اشتراكات منتهية',
      value: String(expired),
      hint: 'بحاجة لتجديد الترخيص',
      icon: Clock3,
      tone: 'rose',
    },
  ] as const;

  return (
    <section className="kooma-home" dir="rtl">
      <header className="home-hero">
        <div className="home-hero-stage" aria-hidden="true">
          <div className="home-hero-glow home-hero-glow-a" />
          <div className="home-hero-glow home-hero-glow-b" />
          <div className="home-hero-grid" />
        </div>

        <div className="home-hero-main">
          <div className="home-hero-copy">
            <div className="home-hero-kicker">
              <span className="home-live-dot" aria-hidden="true" />
              <span>منصة KOOMA · بيانات مباشرة</span>
            </div>
            <h1>
              نظرة تشغيلية
              <span> على المنظومة</span>
            </h1>
            <p>
              متابعة الشركات، الإيراد الشهري التقديري، وطلبات الترقية من نقطة واحدة متصلة بواجهة المنصة.
            </p>
            <div className="home-hero-actions">
              <button type="button" className="home-btn home-btn-primary" onClick={onCompanies}>
                إدارة الشركات
                <ArrowUpLeft size={17} aria-hidden="true" />
              </button>
              <button type="button" className="home-btn home-btn-ghost" onClick={onRefresh}>
                <RefreshCw size={16} aria-hidden="true" />
                تحديث البيانات
              </button>
            </div>
          </div>

          <aside className="home-hero-pulse" aria-label="ملخص الإيراد والاستقرار">
            <div className="home-pulse-mrr">
              <span className="home-pulse-label">
                <Wallet size={15} aria-hidden="true" />
                MRR التقديري
              </span>
              <strong><Money value={data.estimated_mrr}/></strong>
              <small>اشتراكات فعّالة غير منتهية · ليس تحصيلاً فعلياً</small>
            </div>
            <div className="home-pulse-health">
              <HealthRing percent={activeRate} />
              <div className="home-pulse-meta">
                <span>استقرار الأسطول</span>
                <strong>
                  {active}
                  <em> / {total}</em>
                </strong>
                <small>شركات فعّالة من الإجمالي</small>
              </div>
            </div>
          </aside>
        </div>
      </header>

      <div className="home-kpi-grid">
        {kpis.map(item => (
          <article key={item.key} className={`home-kpi home-kpi-${item.tone}`}>
            <div className="home-kpi-head">
              <span>{item.label}</span>
              <item.icon size={18} strokeWidth={2.1} aria-hidden="true" />
            </div>
            <strong>{item.value}</strong>
            <small>{item.hint}</small>
          </article>
        ))}
      </div>

      <div className="home-signal-row">
        <article className="home-signal">
          <div className="home-signal-icon" aria-hidden="true">
            <Sparkles size={18} />
          </div>
          <div>
            <span>شركات جديدة هذا الشهر</span>
            <strong>{data.new_tenants_this_month}</strong>
          </div>
        </article>
        <article className="home-signal home-signal-accent">
          <div className="home-signal-icon" aria-hidden="true">
            <Layers3 size={18} />
          </div>
          <div>
            <span>طلبات ترقية معلّقة</span>
            <strong>{data.pending_upgrade_requests}</strong>
          </div>
        </article>
        <article className="home-signal">
          <div className="home-signal-icon" aria-hidden="true">
            <Activity size={18} />
          </div>
          <div>
            <span>مصدر البيانات</span>
            <strong className="home-signal-source">Platform API</strong>
          </div>
        </article>
      </div>

      <div className="home-ops-grid">
        <article className="home-panel">
          <div className="home-panel-head">
            <div>
              <h2>الشركات المضافة مؤخراً</h2>
              <p>آخر الحسابات الواردة من لوحة المنصة</p>
            </div>
            <button type="button" className="home-link-btn" onClick={onCompanies}>
              عرض الكل
              <ArrowUpLeft size={15} aria-hidden="true" />
            </button>
          </div>

          {data.recent_tenants.length === 0 ? (
            <p className="home-empty">لا توجد شركات حديثة للعرض حالياً.</p>
          ) : (
            <ul className="home-tenant-list">
              {data.recent_tenants.map((tenant, index) => (
                <li key={tenant.id} className="home-tenant-row">
                  <span className="home-tenant-index" aria-hidden="true">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="home-tenant-avatar" aria-hidden="true">
                    {tenant.name.slice(0, 1)}
                  </span>
                  <div className="home-tenant-copy">
                    <strong>{tenant.name}</strong>
                    <small>
                      {formatPlanName(tenant.plan_id)} · {formatJoinedAt(tenant.created_at)}
                    </small>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className="home-panel">
          <div className="home-panel-head">
            <div>
              <h2>توزيع الشركات حسب الباقة</h2>
              <p>الأرقام كما يعيدها الخادم مباشرة</p>
            </div>
          </div>

          {data.plans_breakdown.length === 0 ? (
            <p className="home-empty">لا توجد بيانات توزيع للباقات.</p>
          ) : (
            <ul className="home-plan-list">
              {data.plans_breakdown.map(plan => {
                const width = Math.max(8, Math.round((plan.count / planMax) * 100));
                return (
                  <li key={plan.plan_id} className="home-plan-row">
                    <div className="home-plan-top">
                      <span>{formatPlanName(plan.plan_id)}</span>
                      <strong>
                        {plan.count}
                        <em> شركة</em>
                      </strong>
                    </div>
                    <div className="home-plan-track" aria-hidden="true">
                      <div className="home-plan-fill" style={{ width: `${width}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </article>
      </div>

      {token && <ActionItemsPanel token={token} companies={companies} pendingUpgrades={data.pending_upgrade_requests ?? null} onNavigate={onNavigate} />}
      {token && <TenantGrowthPanel token={token} />}
    </section>
  );
}
