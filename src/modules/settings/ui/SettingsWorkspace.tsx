import {hasPermission as has,canReadPlans} from '../../../core/auth/permissions';
import {SelfRegistrationSettings} from './SelfRegistrationSettings';

import {SettingsPage} from './SettingsPage';

import {PlatformStaffPanel} from '../../staff/ui/PlatformStaffPanel';
import type {PlatformUser} from '../../../core/api/api.types';
import '../../../shared/theme/operations-live.css';

export function SettingsWorkspace({token,user,onInfo}:{token:string;user:PlatformUser;onInfo:(m:string)=>void}) {
  return <div className="kooma-ops-stack">
    <SelfRegistrationSettings token={token} canReadPlans={canReadPlans(user)}/>
    <PlatformStaffPanel token={token} ownId={user.id} canManage={has(user,'managePlatformStaff')}/>
    <div className="kooma-live-disclaimer">الخيارات العامة أدناه إعدادات عرض محلية فقط؛ لا تغيّر سياسات الأمان الفعلية أو إعدادات الخادم.</div>
    <SettingsPage onInfo={onInfo}/>
  </div>;
}
