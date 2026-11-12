import type {CompanyRequest} from '../models/company.request';
import type {CompanyResponse} from '../models/company.response';
import {platformService} from '../../../core/api/platform.service';
import {requestPlatform} from '../../../core/api/apiClient';
export const companyService={
 list:(token:string):Promise<CompanyResponse[]>=>platformService.tenants(token),
 createTenant:(token:string,payload:CompanyRequest):Promise<CompanyResponse>=>platformService.createTenant(token,payload),
 renew:platformService.renew,suspend:platformService.suspend,activate:platformService.activate,startTrial:platformService.startTrial,
 resetOwner:(token:string,id:string)=>requestPlatform<{owner_id:string;temporary_password:string|null}>(`/tenants/${encodeURIComponent(id)}/reset-owner-password`,{method:'POST',accessToken:token,body:JSON.stringify({new_password:null})}),
};
