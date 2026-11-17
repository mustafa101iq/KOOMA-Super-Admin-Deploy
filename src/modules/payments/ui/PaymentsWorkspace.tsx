import {hasPermission as has} from '../../../core/auth/permissions';
import {Info, Wallet} from 'lucide-react';

import {PlatformPaymentsPage} from './PlatformPaymentsPage';

import {PlatformUpgradeRequestsPanel} from '../../subscriptions/ui/PlatformUpgradeRequestsPanel';
import {SectionHero} from '../../../shared/ui/SectionHero';

import type {PlatformUser} from '../../../core/api/api.types';
import '../../../shared/theme/operations-live.css';

export function PaymentsWorkspace({token,user,onInfo,onRefresh}:{token:string;user:PlatformUser;onInfo:(m:string)=>void;onRefresh:()=>void}) {
  return <div className="kooma-ops-stack">
    <SectionHero
      icon={Wallet}
      kicker="المالية · طلبات الترقية مباشرة"
      title="المدفوعات" accent="والتحصيل"
      description="طلبات ترقية اشتراكات الشركات (مباشرة من الخادم)، وسجل فواتير تراخيص المنصة — بعيداً عن جباية المشتركين."
      actions={<span className="sx-hero-note"><Info size={15} aria-hidden="true"/> الفواتير والتحصيل المالي الحقيقي غير مربوطين بعد؛ سجل الفواتير أدناه معاينة.</span>}
    />
    <PlatformUpgradeRequestsPanel token={token} canReview={has(user,'reviewUpgradeRequests')} onChange={onRefresh}/>
    <div className="kooma-live-disclaimer"><strong>Frontend Implemented / Backend Pending — الفواتير والتحصيل المالي الحقيقي غير مربوط بعد.</strong> البيانات التالية هي معاينة للواجهة وليست سندات دفع أو قيوداً مالية من السيرفر.</div>
    <PlatformPaymentsPage onInfo={onInfo} embedded/>
  </div>;
}
