import {useEffect,useRef} from 'react';
import {useMutation,useQueryClient} from '@tanstack/react-query';
import {useAuth} from '../../core/auth/AuthProvider';
import {queryKeys} from '../../core/api/queryKeys';
type Service=Record<string,(...args:never[])=>Promise<unknown>>;
/** Keep feature-specific HTTP signatures; scope cached reads to the current login. */
export function useFeatureService<T extends Service>(service:T,feature:string,reads:readonly string[]):T{
 const {session}=useAuth();
 const alive=useRef(true);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 const client=useQueryClient();
 const mutation=useMutation({mutationFn:(invoke:()=>Promise<unknown>)=>invoke(),retry:false,gcTime:0,
  onSuccess:()=>session&&alive.current?client.invalidateQueries({queryKey:queryKeys.user(session)}):Promise.resolve()});
 return Object.fromEntries(Object.entries(service).map(([name,fn])=>[name,async(...args:unknown[])=>{
  if(!session||!alive.current)throw new Error('Session required');
  const invoke=()=>Reflect.apply(fn,service,args) as Promise<unknown>;
  if(reads.includes(name))return client.fetchQuery({queryKey:[...queryKeys.user(session),feature,name,...args.slice(1)],queryFn:invoke,staleTime:0});
  try{return await mutation.mutateAsync(invoke);}finally{mutation.reset();}
 }])) as unknown as T;
}
