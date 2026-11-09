import {SelfRegistrationSettings} from './SelfRegistrationSettings';
import {PlatformPaymentsPage} from './PlatformPaymentsPage';
import {SettingsPage} from './SettingsPage';
import {PlatformUpgradeRequestsPanel} from './PlatformUpgradeRequestsPanel';
import {PlatformStaffPanel} from './PlatformStaffPanel';
import type {PlatformUser} from '../../../core/api/platform.types';
import '../../../shared/theme/operations-live.css';

function has(user:PlatformUser,permission:string){return user.role==='superAdmin'||user.permissions.includes(permission);}
export function PaymentsWorkspace({token,user,onInfo,onRefresh}:{token:string;user:PlatformUser;onInfo:(m:string)=>void;onRefresh:()=>void}) {
  return <div className="kooma-ops-stack">
    <PlatformUpgradeRequestsPanel token={token} canReview={has(user,'reviewUpgradeRequests')} onChange={onRefresh}/>
    <div className="kooma-live-disclaimer"><strong>Frontend Implemented / Backend Pending — الفواتير والتحصيل المالي الحقيقي غير مربوط بعد.</strong> البيانات التالية هي معاينة للواجهة وليست سندات دفع أو قيوداً مالية من السيرفر.</div>
    <PlatformPaymentsPage onInfo={onInfo}/>
  </div>;
}
export function SettingsWorkspace({token,user,onInfo}:{token:string;user:PlatformUser;onInfo:(m:string)=>void}) {
  return <div className="kooma-ops-stack">
    <SelfRegistrationSettings token={token}/>
    <PlatformStaffPanel token={token} ownId={user.id} canManage={has(user,'managePlatformStaff')}/>
    <div className="kooma-live-disclaimer">الخيارات العامة أدناه إعدادات عرض محلية فقط؛ لا تغيّر سياسات الأمان الفعلية أو إعدادات الخادم.</div>
    <SettingsPage onInfo={onInfo}/>
  </div>;
}
