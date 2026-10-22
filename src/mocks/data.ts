/** UI demo fixtures. The real contract is in core/api/platform.types.ts. */
import { getSavedPlan } from '../core/catalogRuntime';
export type Plan = string;
export type Status = 'active' | 'trial' | 'suspended' | 'expired' | 'cancelled';
export type TenantStatus = 'active' | 'suspended';
export type SubscriptionStatus = 'active' | 'trial' | 'expired' | 'cancelled';
export type Page = 'dashboard' | 'companies' | 'companyDetail' | 'field' | 'plans' | 'payments' | 'support' | 'announcements' | 'audit' | 'settings';
export type NewCompanyForm = {
  name: string; slug: string; phone: string; owner: string; ownerUsername: string;
  ownerPhone: string; ownerPassword: string; package: Plan; trialDays: number;
};
export interface Company {
  id: string; name: string; slug: string; owner: string; phone: string;
  ownerUsername: string; ownerPhone: string;
  /** Province is a UI-only demo field, not in PlatformTenantDto. */
  governorate: string;
  package: Plan;
  /** Combined display status; production uses tenantStatus and subscriptionStatus separately. */
  status: Status;
  tenantStatus: TenantStatus;
  subscriptionStatus: SubscriptionStatus;
  subscribers: number; limit: number; towers: number; towerLimit: number;
  expiry: string;
  previousStatus?: 'active' | 'trial';
}
export type PlanInfo = {
  id: Plan; name: string; monthly: number; subscriberLimit: number;
  towerLimit: number; description: string; features: string[];
};
/** Backend seed values; don't add plans/prices without a matching Platform API plan. */
export const planPrices: PlanInfo[] = [
  {id:'start',name:'KOOMA Start',monthly:180000,subscriberLimit:250,towerLimit:2,description:'الخطة الأساسية',features:['حد المشتركين: 250','حد الأبراج: 2','تُحدد الميزات الفعلية حسب خطة المنصة']},
  {id:'pro',name:'KOOMA Pro',monthly:350000,subscriberLimit:750,towerLimit:5,description:'الخطة المتوسطة',features:['حد المشتركين: 750','حد الأبراج: 5','تُحدد الميزات الفعلية حسب خطة المنصة']},
  {id:'business',name:'KOOMA Business',monthly:750000,subscriberLimit:2000,towerLimit:15,description:'خطة الشركات الكبيرة',features:['حد المشتركين: 2,000','حد الأبراج: 15','تُحدد الميزات الفعلية حسب خطة المنصة']},
];
export const planLabel = (id: Plan) => getSavedPlan(id)?.name ?? planPrices.find(p=>p.id===id)?.name ?? id;
export const planPrice = (id: Plan) => getSavedPlan(id)?.monthly_price ?? planPrices.find(p=>p.id===id)?.monthly ?? 0;
export const getDemoMrr = (companies: Company[]) => companies.reduce((total,c)=>total+(c.tenantStatus==='active'&&c.subscriptionStatus==='active'?planPrice(c.package):0),0);
export const initialCompanies: Company[] = [
 {id:'KMA-DEMO-10254',name:'شبكة النور للاتصالات',slug:'alnoor',owner:'أحمد محمد',ownerUsername:'ahmed_owner',ownerPhone:'07701234567',phone:'07701234567',governorate:'بغداد',package:'pro',status:'active',tenantStatus:'active',subscriptionStatus:'active',subscribers:487,limit:750,towers:3,towerLimit:5,expiry:'2026-11-21'},
 {id:'KMA-DEMO-10255',name:'شبكة الفرات السريعة',slug:'alfurat',owner:'عمار سالم',ownerUsername:'ammar_owner',ownerPhone:'07801234567',phone:'07801234567',governorate:'البصرة',package:'business',status:'active',tenantStatus:'active',subscriptionStatus:'active',subscribers:1120,limit:2000,towers:8,towerLimit:15,expiry:'2026-12-15'},
 {id:'KMA-DEMO-10256',name:'منظومة دجلة للإنترنت',slug:'dijla',owner:'يوسف علي',ownerUsername:'yousif_owner',ownerPhone:'07501234567',phone:'07501234567',governorate:'نينوى',package:'start',status:'trial',tenantStatus:'active',subscriptionStatus:'trial',subscribers:88,limit:250,towers:2,towerLimit:2,expiry:'2026-11-03'},
 {id:'KMA-DEMO-10257',name:'برج الفرات لخدمات النت',slug:'furaat-tower',owner:'مرتضى حسين',ownerUsername:'murtadha_owner',ownerPhone:'07811234567',phone:'07811234567',governorate:'النجف',package:'pro',status:'suspended',tenantStatus:'suspended',subscriptionStatus:'expired',subscribers:340,limit:750,towers:3,towerLimit:5,expiry:'2026-10-01'},
 {id:'KMA-DEMO-10258',name:'دجلة نت الشرق',slug:'dijlanet',owner:'يونس القيسي',ownerUsername:'younis_owner',ownerPhone:'07711234567',phone:'07711234567',governorate:'بغداد',package:'pro',status:'active',tenantStatus:'active',subscriptionStatus:'active',subscribers:512,limit:750,towers:4,towerLimit:5,expiry:'2027-01-30'}
];
/** Fictional historical demo series (IQD), NOT a server dashboard statistic. */
export const revenueMonths = [
 {label:'أيار',total:1050000,start:.17,pro:.34,business:.49},
 {label:'حزيران',total:1190000,start:.16,pro:.35,business:.49},
 {label:'تموز',total:1340000,start:.15,pro:.36,business:.49},
 {label:'آب',total:1420000,start:.15,pro:.34,business:.51},
 {label:'أيلول',total:1520000,start:.13,pro:.35,business:.52},
 {label:'تشرين الأول',total:1670000,start:.12,pro:.36,business:.52}
];
