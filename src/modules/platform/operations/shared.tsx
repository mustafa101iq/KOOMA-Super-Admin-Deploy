import '../../../shared/theme/adminSections.css';
import {useEffect,useState,type ReactNode} from 'react';
import {Info, Search, Users, type LucideIcon} from 'lucide-react';
import type {Plan} from '../../../mocks/data';
import {formatIqd} from '../../../core/money';
// All records in this file are MOCK DATA. This release never calls a server.
export type Notice = (message: string) => void;
export type DemoPayStatus = 'paid' | 'pending' | 'overdue';
export type PaymentRow = {
  id: string; company: string; companyId: string; plan: Plan;
  amount: number; date: string; method: string; status: DemoPayStatus;
};
export type DemoTicketStatus = 'open' | 'progress' | 'closed';
export type TicketRow = {
  id: string; company: string; subject: string; category: string;
  priority: 'high' | 'medium' | 'low'; status: DemoTicketStatus;
  assignee: string; updated: string; details: string;
};
export type Bulletin = {
  id: string; title: string; body: string; audience: string;
  status: 'draft' | 'published'; date: string;
};
export type AuditRow = {
  id: string; actor: string; action: string; subject: string;
  result: 'success' | 'rejected' | 'warning'; date: string; source: string;
};

export const paymentsSeed: PaymentRow[] = [
  { id: 'INV-DEMO-1041', company: 'شبكة النور للاتصالات', companyId: 'KMA-10254', plan: 'pro', amount: 350000, date: '2026-10-18', method: 'زين كاش', status: 'paid' },
  { id: 'INV-DEMO-1042', company: 'شبكة الفرات السريعة', companyId: 'KMA-10255', plan: 'business', amount: 750000, date: '2026-10-17', method: 'تحويل مصرفي', status: 'paid' },
  { id: 'INV-DEMO-1043', company: 'منظومة دجلة للإنترنت', companyId: 'KMA-10256', plan: 'start', amount: 180000, date: '2026-10-20', method: 'نقدي', status: 'pending' },
  { id: 'INV-DEMO-1044', company: 'برج الفرات لخدمات النت', companyId: 'KMA-10257', plan: 'pro', amount: 350000, date: '2026-10-10', method: 'زين كاش', status: 'overdue' },
  { id: 'INV-DEMO-1045', company: 'دجلة نت الشرق', companyId: 'KMA-10258', plan: 'pro', amount: 350000, date: '2026-10-16', method: 'زين كاش', status: 'paid' },
];
export const ticketsSeed: TicketRow[] = [
  { id: 'SUP-DEMO-301', company: 'شبكة النور للاتصالات', subject: 'استفسار عن تحديث حدود الباقة', category: 'تراخيص', priority: 'high', status: 'open', assignee: 'غير معيّن', updated: '2026-10-20', details: 'يريد صاحب الشبكة التأكد من عدد الأبراج المتاح بعد ترقية الباقة.' },
  { id: 'SUP-DEMO-302', company: 'منظومة دجلة للإنترنت', subject: 'صعوبة في تسجيل الدخول', category: 'الحسابات', priority: 'high', status: 'progress', assignee: 'فريق الدعم', updated: '2026-10-19', details: 'محاولة تسجيل دخول تجريبية فشلت. مطلوب فحص حالة حساب المالك فقط.' },
  { id: 'SUP-DEMO-303', company: 'شبكة الفرات السريعة', subject: 'طلب نسخة من فاتورة الترخيص', category: 'الفوترة', priority: 'medium', status: 'closed', assignee: 'قسم الفوترة', updated: '2026-10-18', details: 'تم تسجيل إغلاق تجريبي بعد مراجعة نموذج الفاتورة.' },
  { id: 'SUP-DEMO-304', company: 'دجلة نت الشرق', subject: 'استفسار عن الربط الشبكي', category: 'تقني', priority: 'low', status: 'open', assignee: 'غير معيّن', updated: '2026-10-17', details: 'السؤال عن موعد إتاحة واجهة مؤشرات MikroTik عبر API.' },
];
export const bulletinSeed: Bulletin[] = [
  { id: 'ANN-DEMO-01', title: 'تحديثات إدارة الاشتراكات', body: 'إعلان توضيحي تجريبي عن تحسينات شاشة الاشتراكات.', audience: 'جميع الشركات', status: 'published', date: '2026-10-18' },
  { id: 'ANN-DEMO-02', title: 'تنبيه بخصوص التجديد', body: 'مسودة إشعار للشركات القريبة من انتهاء الترخيص.', audience: 'التراخيص القريبة من الانتهاء', status: 'draft', date: '2026-10-19' },
];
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

export const iqd = formatIqd;
export const paymentLabel: Record<DemoPayStatus, string> = { paid: 'مسددة', pending: 'بانتظار التأكيد', overdue: 'متأخرة' };
export const ticketLabel: Record<DemoTicketStatus, string> = { open: 'مفتوحة', progress: 'قيد المتابعة', closed: 'مغلقة' };
export const priorityLabel = { high: 'عالية', medium: 'متوسطة', low: 'منخفضة' };

export type PageTheme = 'companies' | 'field' | 'payments' | 'support' | 'announcements' | 'audit' | 'settings';
export function PageMasthead({dataSource='demo',theme,icon:Icon,eyebrow,title,description,metric,metricLabel,action}: {
 dataSource?:'api'|'demo';theme:PageTheme;icon:LucideIcon;eyebrow:string;title:string;description:string;
 metric:string;metricLabel:string;action?:ReactNode;
}) {
 return <section className={`v8-masthead v8-masthead-${theme}`} aria-label={title}>
    <div className="v8-mast-copy"><div className="v8-mast-kicker"><span className="v8-mast-dot"/>{eyebrow}<span className="v8-mast-index" dir="ltr">KOOMA / ISP OS</span></div>
      <h1 className="kooma-page-heading"><span className="kooma-heading-icon" aria-hidden="true"><Icon size={25} strokeWidth={1.9}/></span><span>{title}</span></h1><p>{description}</p>
      {action&&<div className="v8-mast-actions">{action}</div>}
    </div>
    <div className="v8-mast-scene v82-mast-scene" aria-label={`${metricLabel}: ${metric}`}>
      <div className="v82-mast-data-card"><div className="v82-mast-data-overline"><span>KOOMA / PLATFORM</span><span className="v82-data-pulse"/></div>
        <small>{metricLabel}</small><strong>{metric}</strong>
        <div className="v82-mast-traces" aria-hidden="true">{[34,57,44,68,50,82,66,94,71,88,74,100].map((h,i)=><span key={i} style={{height:`${h}%`}}/>)}</div>
        <span className="v82-data-note">{dataSource==='api'?'PLATFORM API':'SAMPLE DATA · PREVIEW'}</span>
      </div>
    </div>
  </section>;
}
export function SectionTitle({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="page-heading admin-section-heading"><div><h1>{title}</h1><p>{description}</p></div>{action}</div>;
}
export function DemoCallout({ children }: { children: ReactNode }) {
  return <div className="admin-demo-callout"><Info size={17} aria-hidden="true"/><span>{children}</span></div>;
}
export function Stat({ label, number, icon: Icon, note }: { label: string; number: string; icon: typeof Users; note: string }) {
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
