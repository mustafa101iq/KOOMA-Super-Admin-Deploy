import type {ReactNode} from 'react';
import type {LucideIcon} from 'lucide-react';
import {formatCount, stripBidi} from '../format/index';

export type HeroMeter = {
  icon: LucideIcon; label: string;
  /** Display value (string or formatted node such as <Money/>). */
  value: ReactNode;
  /** Plain text for screen readers when value is a node. */
  valueText?: string;
  caption?: string;
  /** When set, a progress bar and percentage badge are shown. */
  percent?: number;
  facts?: { label: string; value: ReactNode; sub?: ReactNode }[];
};

/**
 * Section-page hero in the home-dashboard family (navy gradient, mint accent),
 * with its own layout: copy on one side, a summary card on the other.
 */
export function SectionHero({ kicker, title, accent, description, actions, meter, icon: TitleIcon }: {
  kicker: string; title: string; accent?: string; description: string;
  actions?: ReactNode; meter?: HeroMeter; icon?: LucideIcon;
}) {
  const pct = meter?.percent === undefined ? undefined : Math.max(0, Math.min(100, Math.round(meter.percent)));
  const MeterIcon = meter?.icon;
  return <header className={`sx-hero${meter ? '' : ' sx-hero-solo'}`}>
    <div className="sx-hero-bg" aria-hidden="true"><span className="sx-orb sx-orb-a"/><span className="sx-orb sx-orb-b"/></div>
    <div className="sx-hero-copy">
      <span className="sx-kicker"><span className="sx-dot" aria-hidden="true"/>{kicker}</span>
      <h1>{TitleIcon && <span className="sx-title-icon" aria-hidden="true"><TitleIcon size={22} strokeWidth={2}/></span>}{title}{accent && <> <span className="sx-accent">{accent}</span></>}</h1>
      <p>{description}</p>
      {actions && <div className="sx-hero-actions">{actions}</div>}
    </div>
    {meter && MeterIcon && <div className="sx-meter" aria-label={`${meter.label}: ${meter.valueText ?? (typeof meter.value === 'string' || typeof meter.value === 'number' ? stripBidi(String(meter.value)) : '')}${pct === undefined ? '' : `، ${pct}%`}`}>
      <div className="sx-meter-main">
        <div className="sx-meter-top"><span><MeterIcon size={15} aria-hidden="true"/>{meter.label}</span>{pct !== undefined && <b>{pct}%</b>}</div>
        <strong>{meter.value}</strong>
        {pct !== undefined && <div className="sx-meter-bar" role="progressbar" aria-label={meter.label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><span style={{width: `${pct}%`}}/></div>}
        {meter.caption && <small>{meter.caption}</small>}
      </div>
      {meter.facts && meter.facts.length > 0 && <div className="sx-meter-facts">
        {meter.facts.map(f => <div key={f.label}><span>{f.label}</span><strong>{f.value}{f.sub && <em> {f.sub}</em>}</strong></div>)}
      </div>}
    </div>}
  </header>;
}

/** Status tile: icon + number, with a bar showing its share of the total. Optional click-to-filter. */
export function StatTile({ icon: Icon, label, value, hint, tone, share, active, onClick }: {
  icon: LucideIcon; label: string; value: number | ReactNode; hint: ReactNode;
  tone: 'blue' | 'mint' | 'amber' | 'rose'; share?: number; active?: boolean; onClick?: () => void;
}) {
  const body = <>
    <span className="sx-tile-icon" aria-hidden="true"><Icon size={19} strokeWidth={2.1}/></span>
    <span className="sx-tile-body">
      <span className="sx-tile-label">{label}</span>
      <strong className="sx-tile-value">{typeof value === 'number' ? <bdi dir="ltr" className="kf-num">{formatCount(value)}</bdi> : value}</strong>
      <small>{hint}</small>
    </span>
    {share !== undefined && <span className="sx-tile-share" aria-hidden="true"><span style={{width: `${Math.max(0, Math.min(100, share))}%`}}/></span>}
  </>;
  const cls = `sx-tile tone-${tone}${active ? ' is-active' : ''}${onClick ? ' is-button' : ''}`;
  return onClick
    ? <button type="button" className={cls} aria-pressed={!!active} onClick={onClick}>{body}</button>
    : <article className={cls}>{body}</article>;
}
