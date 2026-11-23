import {useTenantGrowthController} from '../controllers/useTenantGrowthController';
import {growthPeriodLabel, type GrowthPeriod} from '../models/tenantGrowth.normalize';
import {formatCount} from '../../../shared/format/index';

/** Home card: new companies over time — live GET /stats/tenants. Reuses the home panel styles. */
export function TenantGrowthPanel({token}: {token: string}) {
  const c = useTenantGrowthController(token);
  return <article className="home-panel kooma-growth-panel">
    <div className="home-panel-head">
      <div><h2>الشركات الجديدة عبر الزمن</h2><p>{c.error ? c.error.title : `${formatCount(c.total)} شركة جديدة — ${growthPeriodLabel[c.period]}`}</p></div>
      <select aria-label="الفترة" value={c.period} disabled={c.loading} onChange={e => c.setPeriod(e.target.value as GrowthPeriod)}>
        {(Object.keys(growthPeriodLabel) as GrowthPeriod[]).map(p => <option key={p} value={p}>{growthPeriodLabel[p]}</option>)}
      </select>
    </div>
    {c.loading ? <p className="home-empty">جارٍ التحميل...</p>
      : c.error ? <p className="home-empty">{c.error.message}</p>
      : c.rows.length === 0 ? <p className="home-empty">لا توجد بيانات لهذه الفترة.</p>
      : <ul className="home-plan-list">{c.rows.map(r => <li key={`${r.from}-${r.label}`} className="home-plan-row">
          <div className="home-plan-top"><span>{r.label}</span><strong>{formatCount(r.count)}<em> شركة</em></strong></div>
          <div className="home-plan-track" aria-hidden="true"><div className="home-plan-fill" style={{width: `${Math.max(r.count ? 6 : 0, Math.round(r.count / c.max * 100))}%`}}/></div>
        </li>)}</ul>}
  </article>;
}
