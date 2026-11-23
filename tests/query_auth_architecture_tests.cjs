const fs=require('fs'),path=require('path'),ts=require('typescript'),assert=require('node:assert/strict');
const {QueryClient,QueryObserver,MutationObserver}=require('@tanstack/react-query');
function load(file,stubs={}){const source=fs.readFileSync(path.join(__dirname,'../src',file),'utf8').replace("import {platformApiBaseUrl as baseUrl} from '../config/env';","const baseUrl='/api/v1/platform';").replace('import.meta.env.VITE_PLATFORM_API_BASE_URL','undefined');const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;const m={exports:{}};new Function('exports','require','module',js)(m.exports,n=>n in stubs?stubs[n]:n.startsWith('.')?load(path.posix.normalize(path.posix.join(path.posix.dirname(file),n))+'.ts',stubs):require(n),m);return m.exports;}
const keys=load('core/api/queryKeys.ts').queryKeys;
const session=permissions=>({scope:'first',access_token:'fixture',expiresAt:Date.now()+100000,user:{id:'one',active:true,role:'superAdmin',permissions}});
(async()=>{
let calls=[];
const services={'../services/company.service':{companyService:{list:async()=>{calls.push('companies');return [];}}},'../services/dashboard.service':{dashboardService:{read:async()=>{calls.push('dashboard');return {};}}},'../services/plans.service':{plansService:{list:async()=>{calls.push('plans');return [];}}}};
const options=['companies','dashboard','plans'].map(f=>load(`modules/${f}/controllers/use${f[0].toUpperCase()+f.slice(1)}Query.ts`,services)[f+'QueryOptions']);
for(const [permissions,expected] of [[[],[]],[['manageTenants'],[]],[['viewTenants'],['companies','plans']],[['managePlans'],['plans']],[['viewPlatformStats'],['dashboard']]]){
 const client=new QueryClient({defaultOptions:{queries:{retry:false}}});calls=[];const observers=options.map(f=>new QueryObserver(client,f(session(permissions))));const unsub=observers.map(o=>o.subscribe(()=>{}));await new Promise(setImmediate);assert.deepEqual(calls,expected);unsub.forEach(f=>f());client.clear();
}
console.log('PASS five permission-gated React Query scenarios');
const client=new QueryClient({defaultOptions:{queries:{retry:false,staleTime:Infinity}}}),s=session(['viewTenants']);let reads=0;
const observer=new QueryObserver(client,{queryKey:keys.companies(s),queryFn:async()=>++reads});const unsub=observer.subscribe(()=>{});await new Promise(setImmediate);assert.equal(reads,1);
const other={...s,user:{...s.user,id:'two'},scope:'second'};client.setQueryData(keys.companies(other),99);
const mutation=new MutationObserver(client,{mutationFn:async()=>true,onSuccess:()=>client.invalidateQueries({queryKey:keys.user(s)})});await mutation.mutate();assert.equal(reads,2);assert.equal(client.getQueryData(keys.companies(other)),99);assert.notDeepEqual(keys.companies(s),keys.companies({...s,scope:'next'}));
console.log('PASS mutation invalidation refetches only current user scope');unsub();client.clear();
// Execute the real auth hook with deterministic hooks and real QueryClient cache.
let state=[],cursor=0,effects=[],refs=[],refCursor=0,logoutCalls=0;
const listeners=new Map(),timers=[];global.window={addEventListener:(n,f)=>listeners.set(n,f),removeEventListener:n=>listeners.delete(n),setTimeout:f=>{timers.push(f);return timers.length;},clearTimeout(){}};
const React={createContext:()=>({}),useState:v=>{const i=cursor++;if(!(i in state))state[i]=v;return[state[i],v=>state[i]=v];},useRef:v=>refs[refCursor++]??(refs[refCursor-1]={current:v}),useCallback:f=>f,useMemo:f=>f(),useEffect:f=>effects.push(f)};
const auth=load('core/auth/AuthProvider.tsx',{'react':React,'@tanstack/react-query':{useQueryClient:()=>client},'../api/platform.service':{platformService:{logout:async()=>{logoutCalls++;throw Error('offline');},refresh:async()=>{throw Error('refresh rejected');}}},'../../shared/hooks/unsavedChanges':{allowNavigation:()=>true}});
function render(initial){if(initial!==undefined){state=[initial];refs=[];}cursor=0;refCursor=0;effects=[];const result=auth.useSessionController();effects.forEach(f=>f());return result;}
let controller=render(s);client.setQueryData(keys.companies(s),['private']);await controller.signOut();assert.equal(state[0],null);assert.equal(client.getQueryCache().getAll().length,0);assert.equal(logoutCalls,1);
controller=render(s);client.setQueryData(keys.companies(s),['private']);timers.at(-1)();await new Promise(setImmediate);assert.equal(state[0],null);assert.equal(client.getQueryCache().getAll().length,0);
controller=render(s);listeners.get('kooma-session-expired')({accessToken:'old-token'});assert.equal(state[0],s);listeners.get('kooma-session-expired')({accessToken:'fixture'});assert.equal(state[0],null);
console.log('PASS logout, timer refresh-failure expiry, cache removal and stale 401 isolation');
// Real reset action cannot expose a late password after the feature owner unmounts.
const source=fs.readFileSync(path.join(__dirname,'../src/modules/companies/controllers/useCompanyController.ts'),'utf8');const start=source.indexOf('  async function confirmCompanyAction('),end=source.indexOf(' const create=useMutation',start);const js=ts.transpileModule(source.slice(start,end),{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
let resolve,password=null;const pending=new Promise(r=>resolve=r),epoch={current:0};const has=load('core/auth/permissions.ts').hasPermission;
const action=new Function('session','companyAction','companies','hasPermission','sessionEpoch','companyService','setTemporaryPassword','setCompanyAction','setRefreshIndex','setMessage','getActionError',js+';return confirmCompanyAction;')(session(['manageTenants']),{id:'1',kind:'reset'},[{id:'1'}],has,epoch,{resetOwner:()=>pending},v=>password=v,()=>{},()=>{},()=>{},String);
const result=action(0,'');epoch.current++;resolve({temporary_password:'private'});await result;assert.equal(password,null);console.log('PASS late password response discarded');
// Settings must not bypass the plans read guard through its secondary loader.
let settingsReads=0,planReads=0,settingsEffects=[];
const SettingsReact={useState:v=>[v,()=>{}],useRef:v=>({current:v}),useCallback:f=>f,useEffect:f=>settingsEffects.push(f)};
const settingsController=load('modules/settings/controllers/useSelfRegistrationSettingsController.ts',{
 'react':SettingsReact,'../../../shared/hooks/unsavedChanges':{useUnsavedChanges(){}},
 '../../../shared/hooks/useFeatureService':{useFeatureService:()=>({read:async()=>{settingsReads++;return {self_registration_enabled:false,default_trial_days:7,default_trial_plan_id:'start'};},plans:async()=>{planReads++;return [];}})}
}).useSelfRegistrationSettingsController;
settingsController({token:'fixture',canReadPlans:false});settingsEffects.forEach(f=>f());await new Promise(setImmediate);assert.equal(settingsReads,1);assert.equal(planReads,0);
console.log('PASS settings secondary plans read respects permission');
// The real feature adapter cannot refill a cleared cache from an unmounted controller.
let cleanups=[],resetCount=0;
const adapter=load('shared/hooks/useFeatureService.ts',{
 'react':{useRef:v=>({current:v}),useEffect:f=>cleanups.push(f())},
 '../../core/auth/AuthProvider':{useAuth:()=>({session:s})},
 '@tanstack/react-query':{useQueryClient:()=>client,useMutation:opts=>{const m=new MutationObserver(client,opts);return{mutateAsync:f=>m.mutate(f),reset:()=>{resetCount++;m.reset();}};}}
}).useFeatureService;
let writeCalls=0;const service=adapter({read:async()=>['private'],update:async()=>{writeCalls++;return true;}},'settings',['read']);
assert.deepEqual(await service.read('fixture'),['private']);
assert(client.getQueryCache().getAll().every(q=>!JSON.stringify(q.queryKey).includes('fixture')));
await service.update('fixture');assert.equal(writeCalls,1);assert.equal(resetCount,1);
cleanups.forEach(f=>f());client.clear();await assert.rejects(()=>service.read('fixture'));assert.equal(client.getQueryCache().getAll().length,0);
console.log('PASS feature mutations reset and unmounted features cannot refill cache');
client.clear();
})().catch(e=>{console.error(e);process.exitCode=1;});
