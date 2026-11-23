import type { ApiEnvelope, ApiFailure } from './api.types';
/** API client is isolated from Demo UI. Access tokens stay in memory only and are passed per call;
 * only the refresh token may be persisted (core/auth/tokenStore, "تذكرني"). */
import {platformApiBaseUrl as baseUrl} from '../config/env';
/** Set by AuthProvider: refreshes the session and returns the new access token (or null when it cannot). */
type AuthRefresher=(staleAccessToken:string)=>Promise<string|null>;
let authRefresher:AuthRefresher|null=null;
export function setAuthRefresher(fn:AuthRefresher|null){authRefresher=fn;}
export class PlatformApiError extends Error {
  constructor(public readonly status:number, public readonly code:string, message:string, public readonly details?:unknown){super(message);this.name='PlatformApiError';}
}
export async function requestPlatform<T>(path:string, options:RequestInit & {accessToken?:string;retriedAfterRefresh?:boolean}={}):Promise<T>{
  const {accessToken,headers,retriedAfterRefresh, ...rest}=options;
  const requestHeaders=new Headers(headers);
  requestHeaders.set('Accept','application/json');
  if(rest.body)requestHeaders.set('Content-Type','application/json');
  if(accessToken)requestHeaders.set('Authorization',`Bearer ${accessToken}`);
  const endpoint = `${rest.method || 'GET'} ${baseUrl}${path.split('?')[0]}`;
  let result: Response;
  try {
    result = await fetch(`${baseUrl}${path}`, { ...rest, headers: requestHeaders, credentials: 'omit' });
  } catch (cause) {
    if (rest.signal?.aborted) throw cause;
    throw new PlatformApiError(0, 'network_error', `تعذر الاتصال بالشبكة عند ${endpoint}. افحص اتصال Backend وإعداد Vite Proxy أوCORS وHTTPS عند الاتصال المباشر.`);
  }
  // 401 with a token: try ONE refresh and retry the request once; a second 401 ends the session.
  if(accessToken&&result.status===401&&authRefresher&&!retriedAfterRefresh){
    let fresh:string|null=null;
    try{fresh=await authRefresher(accessToken);}catch{fresh=null;}
    if(fresh)return requestPlatform<T>(path,{...options,accessToken:fresh,retriedAfterRefresh:true});
  }
  if(accessToken&&result.status===401)window.dispatchEvent(Object.assign(new Event('kooma-session-expired'),{accessToken}));
  const contentType = result.headers.get('content-type') || 'غير محدد';
  const context = `${endpoint} (HTTP ${result.status}, Content-Type: ${contentType})`;
  let response:ApiEnvelope<T>|ApiFailure;
  try { response = JSON.parse(await result.text()) as ApiEnvelope<T>|ApiFailure; }
  catch {
    if(result.status===404)throw new PlatformApiError(404,'endpoint_unavailable',`الخدمة غير متاحة على هذا السيرفر. ${context}`);
    if(result.status===403)throw new PlatformApiError(403,'forbidden',`الحساب لا يملك صلاحية الوصول إلى الخدمة. ${context}`);
    if(result.status===401)throw new PlatformApiError(401,'unauthenticated',`انتهت الجلسة أوبيانات الدخول غير صحيحة. ${context}`);
    if([502,503,504].includes(result.status))throw new PlatformApiError(result.status,'proxy_error',`تعذر الوصول إلى Backend عبر Proxy أوGateway؛ تحقق من KOOMA_DEV_API_TARGET والخادم. ${context}`);
    if(contentType.toLowerCase().includes('text/html'))throw new PlatformApiError(result.status,'unexpected_html',`وصلت صفحة HTML بدلاً من JSON الخاص بالـAPI؛ تحقق من توجيه /api وVite Proxy. ${context}`);
    throw new PlatformApiError(result.status,'invalid_response',`تعذر قراءة JSON صالح من الخادم. ${context}`);
  }
  if(!response||typeof response!=='object'||typeof response.success!=='boolean')throw new PlatformApiError(result.status,'invalid_response',`عقد API غير مطابق: الحقل success مطلوب. ${context}`);
  if(!result.ok||!response.success){const error= 'error' in response ? response.error : null; throw new PlatformApiError(result.status,error?.code??'http_error',error?.message??'فشل الاتصال بالخادم',error?.details);}
  if(!('data' in response))throw new PlatformApiError(result.status,'invalid_response',`عقد API غير مطابق: الحقل data مفقود. ${context}`);
  return response.data;
}

export class CreationOutcomeUnknownError extends Error {
  constructor(){super('قد تكون الشركة أُنشئت بالفعل. أُوقف تكرار الإرسال لهذا المعرّف؛ راجع قائمة الشركات مع التيم قبل أي محاولة أخرى.');this.name='CreationOutcomeUnknownError';}
}
export function validationFields(details:unknown):Record<string,string[]> {
  const result:Record<string,string[]>={};
  const walk=(value:unknown,path:string)=>{
    if(Array.isArray(value)){result[path.replace(/\._/g,'.')]=value.filter((x):x is string=>typeof x==='string');return;}
    if(typeof value==='string'){result[path.replace(/\._/g,'.')]=[value];return;}
    if(value&&typeof value==='object')for(const [key,child] of Object.entries(value))walk(child,path?`${path}.${key}`:key);
  };
  walk(details,'');return result;
}
