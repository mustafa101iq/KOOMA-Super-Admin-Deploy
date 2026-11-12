import {blank} from '../models/announcement.form';
import {useFeatureService} from '../../../shared/hooks/useFeatureService';
import {announcementService} from '../services/announcements.service';
import {useCallback,useEffect,useRef,useState} from 'react';

import {type Announcement} from '../../../core/api/operations.live';
import {PlatformApiError,validationFields} from '../../../core/api/apiClient';

export function useLiveAnnouncementsController({token,canManage}:{token:string;canManage:boolean}){
 const contentApi=useFeatureService(announcementService,'announcements',['announcements']);

 const [demo,setDemo]=useState(false),[items,setItems]=useState<Announcement[]>([]),[draft,setDraft]=useState(blank),[editing,setEditing]=useState<string|null>(null),[deleting,setDeleting]=useState<Announcement|null>(null),[query,setQuery]=useState(''),[loading,setLoading]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[fields,setFields]=useState<Record<string,string[]>>({});
 const locked=useRef(false),generation=useRef(0);
 const load=useCallback(async()=>{const current=++generation.current;setLoading(true);setError('');try{const result=await contentApi.announcements(token);if(current===generation.current)setItems(result);}catch(e){if(current===generation.current)setError(e instanceof Error?e.message:'تعذر تحميل التعميمات');}finally{if(current===generation.current)setLoading(false);}},[token]);
 useEffect(()=>{if(canManage)void load();return()=>{generation.current++;};},[canManage,load]);
 async function save(){
  if(locked.current||!canManage)return;
  const input={...draft,title:draft.title.trim(),body:draft.body.trim()};
  if(input.title.length<4||input.title.length>200||input.body.length<10||input.body.length>1200){setError('العنوان من 4 إلى 200 حرف والنص من 10 إلى 1200 حرف.');return;}
  if(!editing&&!window.confirm('إرسال تعميم فعلي إلى حسابات المالكين المحددين داخل التطبيق؟'))return;
  locked.current=true;setBusy(true);setError('');setFields({});setNotice('');
  try{if(editing)await contentApi.edit(token,editing,input);else await contentApi.publish(token,input);setDraft(blank);setEditing(null);setNotice('حُفظ التعميم على الخادم. لا يمثل ذلك إثبات وصول Push أو SMS.');await load();}
  catch(e){setError(e instanceof Error?e.message:'تعذر الحفظ');if(e instanceof PlatformApiError)setFields(validationFields(e.details));}finally{locked.current=false;setBusy(false);}
 }
 async function remove(){if(!deleting||locked.current||!canManage)return;locked.current=true;setBusy(true);try{await contentApi.remove(token,deleting.id);if(editing===deleting.id){setEditing(null);setDraft(blank);}setDeleting(null);setNotice('حُذف التعميم من الخادم.');await load();}catch(e){setError(e instanceof Error?e.message:'تعذر الحذف');}finally{locked.current=false;setBusy(false);}}
 const filtered=items.filter(x=>`${x.title} ${x.body}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));

 return {demo,setDemo,items,draft,setDraft,editing,setEditing,deleting,setDeleting,query,setQuery,loading,busy,error,setError,notice,setNotice,fields,setFields,load,save,remove,filtered};
}
