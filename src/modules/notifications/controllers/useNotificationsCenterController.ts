import type {PlatformNotice,PlatformNotificationsAdapter} from '../models/notification';
import {useCallback,useEffect,useState} from 'react';
import type {Page} from '../../../mocks/data';
export function useNotificationsCenterController({adapter}:{onClose:()=>void;onNavigate:(page:Page)=>void;adapter?:PlatformNotificationsAdapter}){

 const [items,setItems]=useState<PlatformNotice[]>([]),[unread,setUnread]=useState<number|null>(null),[loading,setLoading]=useState(false),[busy,setBusy]=useState<string|null>(null),[error,setError]=useState('');
 const load=useCallback(async()=>{if(!adapter)return;setLoading(true);setError('');try{const result=await adapter.list();setItems(result.items);setUnread(result.unread_count);}catch(e){setError(e instanceof Error?e.message:'تعذر قراءة الإشعارات');}finally{setLoading(false);}},[adapter]);
 useEffect(()=>{void load();},[load]);
 async function read(item:PlatformNotice){if(!adapter||busy)return;setBusy(item.id);setError('');try{await adapter.markRead(item.id);await load();}catch(e){setError(e instanceof Error?e.message:'تعذر تحديث القراءة');}finally{setBusy(null);}}

 return {items,unread,loading,busy,error,load,read};
}
