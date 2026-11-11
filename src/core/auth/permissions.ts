import type {PlatformUser} from '../api/platform.types';

/** Only permissions confirmed in the Platform contract are mapped here.
 * Unknown feature permissions are enforced by the Backend (HTTP 403) until agreed.
 */
const routePermissions:Readonly<Record<string,string>> = {
  dashboard:'viewPlatformStats',
  companies:'viewTenants',
  companyDetail:'viewTenants',
  field:'viewTenants',
  audit:'viewPlatformStats',
  announcements:'manageTenants',
};

export function hasPermission(user:PlatformUser,permission:string):boolean {
  return user.active && (user.role==='superAdmin'||user.permissions.includes(permission));
}

export function canAccessRoute(user:PlatformUser,page:string):boolean {
  if(!user.active)return false;
  const required=routePermissions[page];
  return required===undefined || hasPermission(user,required);
}
