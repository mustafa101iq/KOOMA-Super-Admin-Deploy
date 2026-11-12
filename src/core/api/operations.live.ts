import {requestPlatform} from './apiClient';

export interface PlatformUpgradeRequest {

  id:string;

  tenant:{id:string;name:string;slug:string};

  current_plan_id:string;

  requested_plan_id:string;

  note:string|null;

  status:'pending'|'approved'|'rejected'|string;

  created_by:{id:string;name:string}|null;

  created_at:string;

}

import type {StaffRole} from '../auth/roles';
export type {StaffRole} from '../auth/roles';

export interface PlatformStaff {

  id:string;name:string;username:string;phone:string;

  role:StaffRole;permissions:string[];active:boolean;

}

export const PLATFORM_PERMISSIONS=[

  'viewTenants','manageTenants','managePlans','manageSubscriptions',

  'reviewUpgradeRequests','viewPlatformStats','managePlatformStaff'

] as const;

async function allPages<T>(path:string,token:string):Promise<T[]> {

  const all:T[]=[];

  for (let page=1;page<=100;page++) {

    const separator=path.includes('?')?'&':'?';

    const slice=await requestPlatform<T[]>(`${path}${separator}page=${page}&per_page=100`,{accessToken:token});

    all.push(...slice);

    if(slice.length<100)return all;

  }

  throw new Error('نتائج كثيرة. يرجى تفعيل الصفحات من الخادم.');

}

export const operationsApi={

  upgrades:(token:string)=>allPages<PlatformUpgradeRequest>('/plan-upgrade-requests',token),

  approve:(token:string,id:string,note:string,endsAt?:string)=>requestPlatform<PlatformUpgradeRequest>(`/plan-upgrade-requests/${encodeURIComponent(id)}/approve`,{method:'POST',accessToken:token,body:JSON.stringify({note,...(endsAt?{ends_at:endsAt}:{})})}),

  reject:(token:string,id:string,reason:string)=>requestPlatform<PlatformUpgradeRequest>(`/plan-upgrade-requests/${encodeURIComponent(id)}/reject`,{method:'POST',accessToken:token,body:JSON.stringify({reason:reason||null})}),

  staff:(token:string)=>allPages<PlatformStaff>('/staff',token),

  createStaff:(token:string,payload:{name:string;username:string;phone:string;password:string;role:StaffRole})=>requestPlatform<PlatformStaff>('/staff',{method:'POST',accessToken:token,body:JSON.stringify(payload)}),

  updateStaff:(token:string,id:string,payload:Partial<Pick<PlatformStaff,'name'|'phone'|'role'|'active'>>)=>requestPlatform<PlatformStaff>(`/staff/${encodeURIComponent(id)}`,{method:'PATCH',accessToken:token,body:JSON.stringify(payload)}),

  setPermissions:(token:string,id:string,permissions:string[])=>requestPlatform<PlatformStaff>(`/staff/${encodeURIComponent(id)}/permissions`,{method:'PUT',accessToken:token,body:JSON.stringify({permissions})}),

};

export interface Announcement {id:string;title:string;body:string;audience:string;status:string;date:string;recipients:number;}

export interface AnnouncementInput {title:string;body:string;audience:string;}

export interface TenantActivity {id:string;actor:string;action:string;subject:string;detail:string|null;date:string;source:string;tenant_id:string;}

export const contentApi={

  announcements:(token:string)=>requestPlatform<Announcement[]>('/announcements',{accessToken:token}),

  publish:(token:string,input:AnnouncementInput)=>requestPlatform<Announcement>('/announcements',{method:'POST',accessToken:token,body:JSON.stringify(input)}),

  edit:(token:string,id:string,input:AnnouncementInput)=>requestPlatform<{updated:number}>(`/announcements/${encodeURIComponent(id)}`,{method:'PATCH',accessToken:token,body:JSON.stringify(input)}),

  remove:(token:string,id:string)=>requestPlatform<{deleted:number}>(`/announcements/${encodeURIComponent(id)}`,{method:'DELETE',accessToken:token}),

  activity:(token:string)=>requestPlatform<TenantActivity[]>('/tenant-activity',{accessToken:token}),

};
