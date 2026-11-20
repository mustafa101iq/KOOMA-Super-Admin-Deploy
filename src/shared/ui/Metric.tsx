import type { Status } from '../../mocks/data';
import { LayoutDashboard } from 'lucide-react';
import type { ReactNode } from 'react';
type IconType = typeof LayoutDashboard;
export const statusText: Record<Status, string> = { active: 'فعال', trial: 'تجريبي', suspended: 'موقوف', expired: 'منتهي', cancelled: 'ملغي' };
export const IconBox = ({ icon: Icon, tone = 'blue' }: { icon: IconType; tone?: 'blue' | 'green' | 'red' | 'gray' }) => <span className={`icon-box ${tone}`}><Icon size={19} strokeWidth={2.2}/></span>;

export function Metric({ label, value, icon, tone = 'blue', foot, chip }: { label: string; value: ReactNode; icon: IconType; tone?: 'blue' | 'green' | 'red' | 'gray'; foot: string; chip: string }) {
  return <article className="metric-card">
    <div className="metric-head"><span>{label}</span><IconBox icon={icon} tone={tone}/></div>
    <div className="metric-value">{value}</div>
    <div className="metric-foot"><span className={`metric-chip ${tone}`}>{chip}</span></div>
    <div className="metric-description">{foot}</div>
  </article>;
}

