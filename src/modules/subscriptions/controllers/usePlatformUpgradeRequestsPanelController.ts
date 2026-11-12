import {useFeatureService} from '../../../shared/hooks/useFeatureService';
import {subscriptionService} from '../services/subscriptions.service';
import {useCallback,useEffect,useState} from 'react';

import {type PlatformUpgradeRequest} from '../../../core/api/operations.live';

export function usePlatformUpgradeRequestsPanelController({token,onChange}:{token:string;canReview:boolean;onChange?:()=>void}) {
 const operationsApi=useFeatureService(subscriptionService,'subscriptions',['upgrades']);

  const [items,setItems]=useState<PlatformUpgradeRequest[]>([]);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState<string|null>(null);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [filter,setFilter]=useState<'all'|'pending'|'approved'|'rejected'>('pending');
  const [confirm,setConfirm]=useState<{item:PlatformUpgradeRequest;action:'approve'|'reject'}|null>(null);
  const [note,setNote]=useState('');
  const [endsAt,setEndsAt]=useState('');
  const today=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Baghdad'});
  const load=useCallback(async()=>{setLoading(true);setError('');try{setItems(await operationsApi.upgrades(token));}catch(e){setError(e instanceof Error?e.message:'فشل تحميل طلبات الترقية');}finally{setLoading(false);}},[token]);
  useEffect(()=>{void load();},[load]);
  const view=items.filter(x=>filter==='all'||x.status===filter);
  const pending=items.filter(x=>x.status==='pending').length;
  async function apply(){
    if(!confirm||busy)return;
    const {item,action}=confirm;
    if(action==='approve'&&endsAt&&endsAt<=today){setError('تاريخ النهاية يجب أن يكون بعد اليوم.');return;}
    try {
      setBusy(item.id);setError('');setNotice('');
      if(action==='approve')await operationsApi.approve(token,item.id,note.trim(),endsAt||undefined);
      else await operationsApi.reject(token,item.id,note.trim());
      setConfirm(null);setNote('');setNotice(action==='approve'?'تمت الموافقة على طلب الترقية في الخادم.':'تم رفض طلب الترقية في الخادم.');
      await load();onChange?.();
    }catch(e){setError(e instanceof Error?e.message:'فشل تنفيذ القرار');}finally{setBusy(null);}
  }

 return {loading,busy,error,setError,notice,filter,setFilter,confirm,setConfirm,note,setNote,endsAt,setEndsAt,today,load,view,pending,apply};
}
