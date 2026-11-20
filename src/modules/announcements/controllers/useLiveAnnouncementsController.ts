import {blank} from '../models/announcement.form';
import {useFeatureService} from '../../../shared/hooks/useFeatureService';
import {announcementService} from '../services/announcements.service';
import {useCallback,useEffect,useRef,useState} from 'react';

import {type Announcement} from '../../../core/api/operations.live';
import {PlatformApiError,validationFields} from '../../../core/api/apiClient';
import {normalizeAnnouncements} from '../models/announcement.normalize';
import {describeApiError,type ApiErrorView} from '../../../shared/api/errors';
import {buildCreateRequest,buildUpdateRequest,type AudienceCompany} from '../models/announcement.request';

export function useLiveAnnouncementsController({token,canManage,companies=[]}:{token:string;canManage:boolean;companies?:AudienceCompany[]}){
 const contentApi=useFeatureService(announcementService,'announcements',['announcements']);

 const [items,setItems]=useState<Announcement[]>([]),[draft,setDraft]=useState(blank),[editing,setEditing]=useState<string|null>(null),[deleting,setDeleting]=useState<Announcement|null>(null),[confirming,setConfirming]=useState(false),[query,setQuery]=useState(''),[loading,setLoading]=useState(false),[busy,setBusy]=useState(false),[loadError,setLoadError]=useState<ApiErrorView|null>(null),[error,setError]=useState(''),[notice,setNotice]=useState(''),[fields,setFields]=useState<Record<string,string[]>>({});
 const locked=useRef(false),generation=useRef(0);
 const load=useCallback(async()=>{const current=++generation.current;setLoading(true);setLoadError(null);try{const result=await contentApi.announcements(token);if(current===generation.current)setItems(normalizeAnnouncements(result));}catch(e){if(current===generation.current)setLoadError(describeApiError(e,'خدمة التعميمات'));}finally{if(current===generation.current)setLoading(false);}
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[token]);
 useEffect(()=>{if(canManage)void load();return()=>{generation.current++;};},[canManage,load]);
 function validate(){
  const input={...draft,title:draft.title.trim(),body:draft.body.trim()};
  if(input.title.length<4||input.title.length>200||input.body.length<10||input.body.length>1200){setError('العنوان من 4 إلى 200 حرف والنص من 10 إلى 1,200 حرف.');return null;}
  return input;
 }
 /** New announcements are sent to real owners: ask for confirmation in an in-app dialog first. */
 function save(){if(locked.current||!canManage)return;setError('');if(!validate())return;if(!editing){setConfirming(true);return;}void commit();}
 async function commit(){
  const input=validate();if(!input||locked.current||!canManage)return;
  locked.current=true;setBusy(true);setError('');setFields({});setNotice('');
  try{
   if(editing)await contentApi.edit(token,editing,buildUpdateRequest(input));
   else{const built=buildCreateRequest(input,companies);if(!built.ok){setError(built.message);setConfirming(false);return;}await contentApi.publish(token,built.request);}
   setDraft(blank);setEditing(null);setConfirming(false);setNotice('حُفظ التعميم على الخادم. لا يمثل ذلك إثبات وصول Push أو SMS.');await load();}
  catch(e){const v=describeApiError(e,'نشر التعميمات');setError(`${v.title}: ${v.message}`);if(e instanceof PlatformApiError)setFields(validationFields(e.details));setConfirming(false);}finally{locked.current=false;setBusy(false);}
 }
 async function remove(){if(!deleting||locked.current||!canManage)return;locked.current=true;setBusy(true);setError('');try{await contentApi.remove(token,deleting.id);if(editing===deleting.id){setEditing(null);setDraft(blank);}setDeleting(null);setNotice('حُذف التعميم من الخادم.');await load();}catch(e){const v=describeApiError(e,'حذف التعميمات');setError(`${v.title}: ${v.message}`);}finally{locked.current=false;setBusy(false);}}
 const filtered=items.filter(x=>`${x.title} ${x.body} ${x.audience}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));

 return {items,draft,setDraft,editing,setEditing,deleting,setDeleting,confirming,setConfirming,query,setQuery,loading,busy,loadError,error,setError,notice,setNotice,fields,setFields,load,save,commit,remove,filtered};
}
