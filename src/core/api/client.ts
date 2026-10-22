import type { ApiEnvelope, ApiFailure } from './platform.types';
/** API client is isolated from Demo UI. DO NOT put access tokens in localStorage. */
const baseUrl = (import.meta.env.VITE_PLATFORM_API_BASE_URL || '/api/v1/platform').replace(/\/$/, '');
export class PlatformApiError extends Error {
  constructor(public readonly status:number, public readonly code:string, message:string){super(message);this.name='PlatformApiError';}
}
export async function requestPlatform<T>(path:string, options:RequestInit & {accessToken?:string}={}):Promise<T>{
  const {accessToken,headers, ...rest}=options;
  const requestHeaders=new Headers(headers);
  requestHeaders.set('Accept','application/json');
  if(rest.body)requestHeaders.set('Content-Type','application/json');
  if(accessToken)requestHeaders.set('Authorization',`Bearer ${accessToken}`);
  const result=await fetch(`${baseUrl}${path}`,{
    ...rest,headers:requestHeaders,credentials:'omit',
  });
  let response:ApiEnvelope<T>|ApiFailure;
  try{response=await result.json() as ApiEnvelope<T>|ApiFailure;}catch{throw new PlatformApiError(result.status,'invalid_response','استجابة غير صالحة من الخادم');}
  if(!result.ok||!response.success){const error= 'error' in response ? response.error : null; throw new PlatformApiError(result.status,error?.code??'http_error',error?.message??'فشل الاتصال بالخادم');}
  return response.data;
}
