import {requestPlatform,PlatformApiError} from './apiClient';
export interface PlatformSettings {self_registration_enabled:boolean;default_trial_days:number;default_trial_plan_id:string;}
export function parseSettings(value:unknown):PlatformSettings {
 if(!value||typeof value!=='object')throw new PlatformApiError(200,'invalid_response','استجابة الإعدادات غير مطابقة للعقد');
 const x=value as Record<string,unknown>;
 if(typeof x.self_registration_enabled!=='boolean'||!Number.isInteger(x.default_trial_days)||typeof x.default_trial_plan_id!=='string')throw new PlatformApiError(200,'invalid_response','حقول الإعدادات غير مطابقة للعقد؛ لم تُستخدم قيم افتراضية');
 return {self_registration_enabled:x.self_registration_enabled,default_trial_days:x.default_trial_days as number,default_trial_plan_id:x.default_trial_plan_id};
}
export function changedSettings(saved:PlatformSettings,draft:PlatformSettings):Partial<PlatformSettings>{const patch:Partial<PlatformSettings>={};if(saved.self_registration_enabled!==draft.self_registration_enabled)patch.self_registration_enabled=draft.self_registration_enabled;if(saved.default_trial_days!==draft.default_trial_days)patch.default_trial_days=draft.default_trial_days;if(saved.default_trial_plan_id!==draft.default_trial_plan_id)patch.default_trial_plan_id=draft.default_trial_plan_id;return patch;}
export const settingsApi={read:async(token:string)=>parseSettings(await requestPlatform<unknown>('/settings',{accessToken:token})),update:(token:string,patch:Partial<PlatformSettings>)=>requestPlatform<unknown>('/settings',{method:'PATCH',accessToken:token,body:JSON.stringify(patch)})};
