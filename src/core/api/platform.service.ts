import {requestPlatform} from './apiClient';
import type { PlatformPlan, PlatformTenant, PlatformLoginSuccess, PlatformDashboard, CreateTenantRequest, PlatformTenantNetwork, PlatformTenantStats } from './api.types';
/** Raw Platform API contract; feature controllers govern loading and permissions. */
export const platformService={
  me:(token:string)=>requestPlatform<{user: import('./api.types').PlatformUser}>('/auth/me',{accessToken:token}),
  logout:(token:string,refreshToken:string)=>requestPlatform<{logged_out:boolean}>('/auth/logout',{method:'POST',accessToken:token,body:JSON.stringify({refresh_token:refreshToken})}),
  login:(identifier:string,password:string,rememberMe=true)=>requestPlatform<PlatformLoginSuccess>('/auth/login',{method:'POST',body:JSON.stringify({identifier,password,device:typeof navigator!=='undefined'?navigator.userAgent.slice(0,120):'web',platform:'web',remember_me:rememberMe})}),
  /** POST /auth/refresh — returns tokens only (no user). The old refresh token is invalid immediately (rotation). */
  refresh:(refreshToken:string)=>requestPlatform<{access_token:string;refresh_token:string;token_type?:string;expires_in:number}>('/auth/refresh',{method:'POST',body:JSON.stringify({refresh_token:refreshToken})}),
  plans:(token:string)=>requestPlatform<PlatformPlan[]>('/plans',{accessToken:token}),
  createPlan:(token:string,payload:Omit<PlatformPlan,'tenants_count'>)=>requestPlatform<PlatformPlan>('/plans',{method:'POST',accessToken:token,body:JSON.stringify(payload)}),
  updatePlan:(token:string,id:string,payload:Partial<Omit<PlatformPlan,'id'|'tenants_count'>>)=>requestPlatform<PlatformPlan>(`/plans/${encodeURIComponent(id)}`,{method:'PATCH',accessToken:token,body:JSON.stringify(payload)}),
  disablePlan:(token:string,id:string)=>requestPlatform<unknown>(`/plans/${encodeURIComponent(id)}`,{method:'DELETE',accessToken:token}),
  tenants:async(token:string):Promise<PlatformTenant[]>=>{
    const rows:PlatformTenant[]=[];
    // Backend caps per_page at 100. Collect every page rather than silently showing only the first page.
    for(let page=1;page<=100;page++){
      const segment=await requestPlatform<PlatformTenant[]>(`/tenants?page=${page}&per_page=100`,{accessToken:token});
      rows.push(...segment);
      if(segment.length<100)return rows;
    }
    throw new Error('عدد الشركات تجاوز حد جلب القائمة. فعّل التصفح الصفحي من الخادم.');
  },
  dashboard:(token:string)=>requestPlatform<PlatformDashboard>('/dashboard',{accessToken:token}),
  tenantStats:(token:string,id:string)=>requestPlatform<PlatformTenantStats>(`/tenants/${encodeURIComponent(id)}/stats`,{accessToken:token}),
  tenantNetwork:(token:string,id:string)=>requestPlatform<PlatformTenantNetwork>(`/tenants/${encodeURIComponent(id)}/network`,{accessToken:token}),
  createTenant:(token:string,payload:CreateTenantRequest)=>requestPlatform<PlatformTenant>('/tenants',{method:'POST',accessToken:token,body:JSON.stringify(payload)}),
  suspend:(token:string,id:string,reason:string)=>requestPlatform<{suspended:boolean}>(`/tenants/${id}/suspend`,{method:'POST',accessToken:token,body:JSON.stringify({reason})}),
  activate:(token:string,id:string)=>requestPlatform<{activated:boolean}>(`/tenants/${id}/activate`,{method:'POST',accessToken:token}),
  startTrial:(token:string,id:string,days:number)=>requestPlatform<unknown>(`/tenants/${id}/subscription/start-trial`,{method:'POST',accessToken:token,body:JSON.stringify({days})}),
  renew:(token:string,id:string,months:number)=>requestPlatform<unknown>(`/tenants/${id}/subscription/renew`,{method:'POST',accessToken:token,body:JSON.stringify({months})}),
};
