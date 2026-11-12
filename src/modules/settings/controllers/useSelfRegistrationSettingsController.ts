import {useFeatureService} from '../../../shared/hooks/useFeatureService';
import {settingsService} from '../services/settings.service';
import {useUnsavedChanges} from '../../../shared/hooks/unsavedChanges';
import {useCallback,useEffect,useRef,useState} from 'react';
import {changedSettings,type PlatformSettings} from '../../../core/api/platform.settings';

import {PlatformApiError,validationFields} from '../../../core/api/apiClient';
import type {PlatformPlan} from '../../../core/api/api.types';
export function useSelfRegistrationSettingsController({token,canReadPlans}:{token:string;canReadPlans?:boolean}){
 const settingsApi=useFeatureService(settingsService,'settings',['read', 'plans']);

 const [saved,setSaved]=useState<PlatformSettings|null>(null),[draft,setDraft]=useState<PlatformSettings|null>(null),[plans,setPlans]=useState<PlatformPlan[]>([]),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[fields,setFields]=useState<Record<string,string[]>>({});const [needsReload,setNeedsReload]=useState(false);const lock=useRef(false),generation=useRef(0);
 const load=useCallback(async()=>{const current=++generation.current;setLoading(true);setError('');try{const [settings,list]=await Promise.all([settingsApi.read(token),canReadPlans?settingsApi.plans(token):Promise.resolve([])]);if(current===generation.current){setSaved(settings);setDraft(settings);setPlans(list);setNeedsReload(false);setFields({});}}catch(e){if(current===generation.current){setSaved(null);setDraft(null);setError(e instanceof Error?e.message:'تعذر قراءة الإعدادات');}}finally{if(current===generation.current)setLoading(false);}},[token,canReadPlans]);
 useEffect(()=>{void load();return()=>{generation.current++;};},[load]);
 const hasChanges=!!saved&&!!draft&&Object.keys(changedSettings(saved,draft)).length>0;
 useUnsavedChanges(hasChanges,busy);
 const change=(patch:Partial<PlatformSettings>)=>{setDraft(x=>x?{...x,...patch}:x);setFields(previous=>Object.fromEntries(Object.entries(previous).filter(([key])=>!(key in patch))));setNotice('');};
 async function save(){if(!saved||!draft||lock.current||loading||needsReload)return;if(!Number.isInteger(draft.default_trial_days)||draft.default_trial_days<1||draft.default_trial_days>90){setFields({default_trial_days:['القيمة عدد صحيح من 1 إلى 90']});return;}if(!draft.default_trial_plan_id){setFields({default_trial_plan_id:['اختاري باقة فعلية']});return;}const patch=changedSettings(saved,draft);if(!Object.keys(patch).length)return;lock.current=true;setBusy(true);setError('');setNotice('');setFields({});setNeedsReload(true);try{await settingsApi.update(token,patch);const confirmed=await settingsApi.read(token);setSaved(confirmed);setDraft(confirmed);setNeedsReload(false);setNotice('تم الحفظ وإعادة قراءة القيم المؤكدة من السيرفر.');}catch(e){if(e instanceof PlatformApiError){setFields(validationFields(e.details));if([400,401,403,409,422].includes(e.status)&&e.code!=='invalid_response')setNeedsReload(false);}setError(e instanceof Error?e.message:'تعذر الحفظ؛ تحققي من القيم المحفوظة قبل إعادة المحاولة');}finally{lock.current=false;setBusy(false);}}

 return {saved,draft,setDraft,plans,loading,busy,error,setError,notice,fields,setFields,needsReload,load,hasChanges,change,save};
}
