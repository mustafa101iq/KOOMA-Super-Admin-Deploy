import {useFeatureService} from '../../../shared/hooks/useFeatureService';
import {activityService} from '../services/activity.service';
import {useCallback,useEffect,useState} from 'react';

import {type TenantActivity} from '../../../core/api/operations.live';
import {normalizeActivity} from '../models/activity.normalize';
import {collectPages} from '../../../shared/api/collectPages';
import {PlatformApiError} from '../../../core/api/apiClient';

/** The server pages /tenant-activity (20 by default, meta.total). Read up to 200 rows; fall back to the bare call if paging params are rejected. */
export async function loadAllActivity(fetchPage:(page:number,perPage:number)=>Promise<unknown>,fetchDefault:()=>Promise<unknown>):Promise<TenantActivity[]>{
 try{return (await collectPages(fetchPage,normalizeActivity,{perPage:100,maxPages:2})).items;}
 catch(e){if(e instanceof PlatformApiError&&(e.status===400||e.status===422))return normalizeActivity(await fetchDefault());throw e;}
}

export function useLiveActivityController({token,canView}:{token:string;canView:boolean}){
 const contentApi=useFeatureService(activityService,'activity',['activity']);

 const [rows,setRows]=useState<TenantActivity[]>([]),[loading,setLoading]=useState(false),[error,setError]=useState(''),[query,setQuery]=useState(''),[actor,setActor]=useState('all'),[page,setPage]=useState(1),[demo,setDemo]=useState(false);
 const load=useCallback(async()=>{setLoading(true);setError('');try{setRows(await loadAllActivity((p,n)=>contentApi.activity(token,p,n),()=>contentApi.activity(token)));}catch(e){setError(e instanceof Error?e.message:'تعذر تحميل النشاط');}finally{setLoading(false);}},[token]);
 useEffect(()=>{if(canView)void load();},[canView,load]);
 const filtered=rows.filter(x=>(actor==='all'||x.actor===actor)&&`${x.actor} ${x.action} ${x.subject} ${x.detail??''} ${x.tenant_id}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
 const pages=Math.max(1,Math.ceil(filtered.length/20));const current=Math.min(page,pages);

 return {rows,loading,error,query,setQuery,actor,setActor,setPage,demo,setDemo,load,filtered,pages,current};
}
