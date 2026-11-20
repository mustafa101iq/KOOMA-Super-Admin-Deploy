import type {PlatformNotice,PlatformNotificationsAdapter} from '../models/notification';
import {useCallback,useEffect,useState} from 'react';
import type {Page} from '../../../mocks/data';
import {describeApiError,type ApiErrorView} from '../../../shared/api/errors';

export function useNotificationsCenterController({adapter}:{onClose:()=>void;onNavigate:(page:Page)=>void;adapter?:PlatformNotificationsAdapter}){
 const [items,setItems]=useState<PlatformNotice[]>([]),[unread,setUnread]=useState<number|null>(null),[loading,setLoading]=useState(false),[busy,setBusy]=useState<string|null>(null),[error,setError]=useState<ApiErrorView|null>(null),[actionError,setActionError]=useState('');
 const load=useCallback(async()=>{if(!adapter)return;setLoading(true);setError(null);try{const result=await adapter.list();setItems(result.items);setUnread(result.unread_count);}catch(e){setError(describeApiError(e,'خدمة الإشعارات'));}finally{setLoading(false);}},[adapter]);
 useEffect(()=>{void load();},[load]);
 async function read(item:PlatformNotice){if(!adapter||busy)return;setBusy(item.id);setActionError('');try{await adapter.markRead(item.id);await load();}catch(e){const v=describeApiError(e,'تحديث الإشعارات');setActionError(`${v.title}: ${v.message}`);}finally{setBusy(null);}}
 async function readAll(){if(!adapter?.markAllRead||busy)return;setBusy('all');setActionError('');try{await adapter.markAllRead();await load();}catch(e){const v=describeApiError(e,'تحديث الإشعارات');setActionError(`${v.title}: ${v.message}`);}finally{setBusy(null);}}
 return {items,unread,loading,busy,error,actionError,load,read,readAll};
}
