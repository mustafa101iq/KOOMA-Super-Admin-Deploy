import type {Page} from '../../mocks/data';
import {Building2,Headphones,Layers3,LayoutDashboard,Megaphone,RadioTower,Settings2,ShieldCheck,Wallet} from 'lucide-react';
type IconType = typeof LayoutDashboard;
export const nav: { title: string; page: Page; icon: IconType }[] = [
  { title: 'الرئيسية', page: 'dashboard', icon: LayoutDashboard },
  { title: 'الشركات والأبراج', page: 'companies', icon: Building2 },
  { title: 'الاشتراكات الميدانية', page: 'field', icon: RadioTower },
  { title: 'باقات المنصة SaaS', page: 'plans', icon: Layers3 },
  { title: 'المدفوعات والتحصيل', page: 'payments', icon: Wallet },
  { title: 'الدعم الفني للشركات', page: 'support', icon: Headphones },
  { title: 'الإعلانات والتعميمات', page: 'announcements', icon: Megaphone },
  { title: 'سجل العمليات الأمني', page: 'audit', icon: ShieldCheck },
  { title: 'إعدادات النظام', page: 'settings', icon: Settings2 },
];
