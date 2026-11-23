import {hasPermission as has,canReadPlans} from '../../../core/auth/permissions';
import {Settings2} from 'lucide-react';
import {SelfRegistrationSettings} from './SelfRegistrationSettings';

import {SettingsPage} from './SettingsPage';
import {AppVersionPanel} from './AppVersionPanel';

import {PlatformStaffPanel} from '../../staff/ui/PlatformStaffPanel';
import {SectionHero} from '../../../shared/ui/SectionHero';
import type {PlatformUser} from '../../../core/api/api.types';
import '../../../shared/theme/operations-live.css';

export function SettingsWorkspace({token,user,onInfo}:{token:string;user:PlatformUser;onInfo:(m:string)=>void}) {
  return <div className="kooma-ops-stack">
    <SectionHero
      icon={Settings2}
      kicker="الإعدادات · Platform API"
      title="إعدادات" accent="النظام"
      description="التسجيل الذاتي للشركات، موظفو KOOMA وصلاحياتهم، وتفضيلات العرض المحلية لمساحة العمل."
    />
    <SelfRegistrationSettings token={token} canReadPlans={canReadPlans(user)}/>
    <PlatformStaffPanel token={token} ownId={user.id} canManage={has(user,'managePlatformStaff')}/>
    <AppVersionPanel token={token}/>
    <div className="kooma-live-disclaimer">الخيارات العامة أدناه إعدادات عرض محلية فقط؛ لا تغيّر سياسات الأمان الفعلية أو إعدادات الخادم.</div>
    <SettingsPage onInfo={onInfo} embedded/>
  </div>;
}
