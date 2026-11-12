import {hasPermission as has} from '../../../core/auth/permissions';

import {PlatformPaymentsPage} from './PlatformPaymentsPage';

import {PlatformUpgradeRequestsPanel} from '../../subscriptions/ui/PlatformUpgradeRequestsPanel';

import type {PlatformUser} from '../../../core/api/api.types';
import '../../../shared/theme/operations-live.css';

export function PaymentsWorkspace({token,user,onInfo,onRefresh}:{token:string;user:PlatformUser;onInfo:(m:string)=>void;onRefresh:()=>void}) {
  return <div className="kooma-ops-stack">
    <PlatformUpgradeRequestsPanel token={token} canReview={has(user,'reviewUpgradeRequests')} onChange={onRefresh}/>
    <div className="kooma-live-disclaimer"><strong>Frontend Implemented / Backend Pending — الفواتير والتحصيل المالي الحقيقي غير مربوط بعد.</strong> البيانات التالية هي معاينة للواجهة وليست سندات دفع أو قيوداً مالية من السيرفر.</div>
    <PlatformPaymentsPage onInfo={onInfo}/>
  </div>;
}
