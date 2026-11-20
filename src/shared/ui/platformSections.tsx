import '../theme/adminSections.css';
import {useEffect,useState,type ReactNode} from 'react';
import {Info, Search, Users, type LucideIcon} from 'lucide-react';
import {formatMoney} from '../format/index';
import {SectionHero} from './SectionHero';
// Only auditSeed below is mock data (clearly labelled demo audit view). Payments, support and announcements are live.
export type Notice = (message: string) => void;
export type AuditRow = {
  id: string; actor: string; action: string; subject: string;
  result: 'success' | 'rejected' | 'warning'; date: string; source: string;
};

export const auditSeed: AuditRow[] = [
  { id: 'LOG-DEMO-8001', actor: 'Super Admin تجريبي', action: 'تسجيل دخول', subject: 'حساب الإدارة', result: 'success', date: '2026-10-20 09:42', source: 'بوابة الإدارة' },
  { id: 'LOG-DEMO-8002', actor: 'فريق الفوترة', action: 'تغيير حالة فاتورة', subject: 'INV-DEMO-1041', result: 'success', date: '2026-10-19 16:14', source: 'نظام الفوترة' },
  { id: 'LOG-DEMO-8003', actor: 'مستخدم تجريبي', action: 'محاولة وصول مرفوضة', subject: 'إعدادات الترخيص', result: 'rejected', date: '2026-10-19 11:30', source: 'الصلاحيات' },
  { id: 'LOG-DEMO-8004', actor: 'مهمة النظام', action: 'تنبيه انتهاء ترخيص', subject: 'KMA-10257', result: 'warning', date: '2026-10-18 08:00', source: 'التراخيص' },
  { id: 'LOG-DEMO-8005', actor: 'Super Admin تجريبي', action: 'تعديل باقة', subject: 'KMA-10255', result: 'success', date: '2026-10-17 10:05', source: 'إدارة الشركات' },
];

// Persist harmless mock UI changes across tab switches/reloads. Never store real secrets here.
export function useDemoState<T>(key: string, fallback: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const stored = localStorage.getItem(key);
      return stored ? JSON.parse(stored) as T : fallback;
    } catch { return fallback; }
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage may be blocked */ }
  }, [key, value]);
  return [value, setValue] as const;
}

/** @deprecated use formatMoney / <Money/> from shared/format. */
export const iqd = formatMoney;

export type PageTheme = 'companies' | 'field' | 'payments' | 'support' | 'announcements' | 'audit' | 'settings';
/** Section page header — rendered in the home-dashboard family via SectionHero. `theme`/`eyebrow` kept for API compatibility. */
export function PageMasthead({dataSource='demo',theme,icon:Icon,eyebrow,title,description,metric,metricLabel,action}: {
 dataSource?:'api'|'demo';theme:PageTheme;icon:LucideIcon;eyebrow:string;title:string;description:string;
 metric:ReactNode;metricLabel:string;action?:ReactNode;
}) {
 return <div className={`sx-masthead sx-masthead-${theme}`} data-eyebrow={eyebrow}>
   <SectionHero
     kicker={dataSource==='api'?'Platform API · بيانات مباشرة':'معاينة · بيانات تجريبية'}
     icon={Icon} title={title} description={description}
     actions={action||undefined}
     meter={{icon:Icon,label:metricLabel,value:metric,caption:dataSource==='api'?'حسب Platform API':'أرقام عينة للعرض فقط'}}
   />
 </div>;
}
export function SectionTitle({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="page-heading admin-section-heading"><div><h1>{title}</h1><p>{description}</p></div>{action}</div>;
}
export function DemoCallout({ children }: { children: ReactNode }) {
  return <div className="admin-demo-callout"><Info size={17} aria-hidden="true"/><span>{children}</span></div>;
}
export function Stat({ label, number, icon: Icon, note }: { label: string; number: ReactNode; icon: typeof Users; note: string }) {
  return <article className="panel admin-stat"><span className="admin-stat-icon"><Icon size={20}/></span><span className="admin-stat-label">{label}</span><strong>{number}</strong><small>{note}</small></article>;
}
export function SearchBox({ value, onChange, placeholder = 'بحث...' }: { value: string; onChange: (value: string) => void; placeholder?: string }) {
  return <label className="admin-input-wrap"><Search size={16}/><input value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder}/></label>;
}
export function StatePill({ kind, label }: { kind: string; label: string }) {
  return <span className={`admin-state state-${kind}`}>{label}</span>;
}
export function Empty({ title = 'ماكو نتائج تطابق البحث' }: { title?: string }) {
  return <div className="admin-empty"><Search size={24}/><strong>{title}</strong><small>غيّري الفلاتر حتى تظهر النتائج.</small></div>;
}
export function downloadCsv(filename: string, headings: string[], rows: Array<Array<string | number>>) {
  const escape = (x: string | number) => `"${String(x).replaceAll('"', '""')}"`;
  const csv = '\ufeff' + [headings, ...rows].map(row => row.map(escape).join(',')).join('\r\n');
  const href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = href; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  window.setTimeout(() => URL.revokeObjectURL(href), 1000);
}

/** Field subscriptions: centralized overview, not a MikroTik live-monitoring API. */
