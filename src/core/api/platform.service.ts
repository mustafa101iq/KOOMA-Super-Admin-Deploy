import {requestPlatform} from './client';
import type { PlatformPlan, PlatformTenant, PlatformLoginSuccess, PlatformDashboard, CreateTenantRequest } from './platform.types';
/** Not invoked in Preview mode: wire through real auth and permission guards later. */
export const platformService={
  login:(identifier:string,password:string)=>requestPlatform<PlatformLoginSuccess>('/auth/login',{method:'POST',body:JSON.stringify({identifier,password,platform:'web'})}),
  plans:(token:string)=>requestPlatform<PlatformPlan[]>('/plans',{accessToken:token}),
  createPlan:(token:string,payload:Omit<PlatformPlan,'tenants_count'>)=>requestPlatform<PlatformPlan>('/plans',{method:'POST',accessToken:token,body:JSON.stringify(payload)}),
  updatePlan:(token:string,id:string,payload:Partial<Omit<PlatformPlan,'id'|'tenants_count'>>)=>requestPlatform<PlatformPlan>(`/plans/${encodeURIComponent(id)}`,{method:'PATCH',accessToken:token,body:JSON.stringify(payload)}),
  disablePlan:(token:string,id:string)=>requestPlatform<unknown>(`/plans/${encodeURIComponent(id)}`,{method:'DELETE',accessToken:token}),
  tenants:(token:string)=>requestPlatform<PlatformTenant[]>('/tenants',{accessToken:token}),
  dashboard:(token:string)=>requestPlatform<PlatformDashboard>('/dashboard',{accessToken:token}),
  createTenant:(token:string,payload:CreateTenantRequest)=>requestPlatform<PlatformTenant>('/tenants',{method:'POST',accessToken:token,body:JSON.stringify(payload)}),
  suspend:(token:string,id:string,reason:string)=>requestPlatform<{suspended:boolean}>(`/tenants/${id}/suspend`,{method:'POST',accessToken:token,body:JSON.stringify({reason})}),
  activate:(token:string,id:string)=>requestPlatform<{activated:boolean}>(`/tenants/${id}/activate`,{method:'POST',accessToken:token}),
  startTrial:(token:string,id:string,days:number)=>requestPlatform<unknown>(`/tenants/${id}/subscription/start-trial`,{method:'POST',accessToken:token,body:JSON.stringify({days})}),
  renew:(token:string,id:string,months:number)=>requestPlatform<unknown>(`/tenants/${id}/subscription/renew`,{method:'POST',accessToken:token,body:JSON.stringify({months})}),
};
