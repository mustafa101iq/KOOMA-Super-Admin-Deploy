import {hasPermission as has} from '../../../core/auth/permissions';
import {Wallet} from 'lucide-react';

import {InvoicesPanel} from './InvoicesPanel';
import {PlatformUpgradeRequestsPanel} from '../../subscriptions/ui/PlatformUpgradeRequestsPanel';
import {SectionHero} from '../../../shared/ui/SectionHero';

import type {PlatformUser} from '../../../core/api/api.types';
import '../../../shared/theme/operations-live.css';

/** Paying and issuing invoices require managePlatformBilling only (backend a568ef8); the server still enforces 403. */
export const canRecordInvoicePayments = (user: PlatformUser) => has(user, 'managePlatformBilling');
/** Creating invoices: the deployed role grants managePlatformBilling. */
export const canCreateInvoices = (user: PlatformUser) => has(user, 'managePlatformBilling') || has(user, 'manageBilling');

export function PaymentsWorkspace({token,user,onRefresh,companies=[]}:{token:string;user:PlatformUser;onInfo?:(m:string)=>void;onRefresh:()=>void;companies?:{id:string;name:string}[]}) {
  return <div className="kooma-ops-stack">
    <SectionHero
      icon={Wallet}
      kicker="المالية · Platform API مباشرة"
      title="المدفوعات" accent="والتحصيل"
      description="فواتير تراخيص الشركات على منصة KOOMA وطلبات ترقية اشتراكاتها — مباشرة من الخادم، بعيداً عن جباية المشتركين."
    />
    <InvoicesPanel token={token} canRecord={canRecordInvoicePayments(user)} canCreate={canCreateInvoices(user)} companies={companies.map(c=>({id:c.id,name:c.name}))}/>
    <PlatformUpgradeRequestsPanel token={token} canReview={has(user,'reviewUpgradeRequests')} onChange={onRefresh}/>
  </div>;
}
