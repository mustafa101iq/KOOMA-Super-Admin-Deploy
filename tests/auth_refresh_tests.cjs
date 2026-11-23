// Phase B: refresh-token rotation, single-flight + cross-tab lock, storage policy, 401 → refresh → retry.
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),ts=require('../node_modules/typescript');
const src=path.join(__dirname,'../src');
function load(rel,imports={}){const code=fs.readFileSync(path.join(src,rel),'utf8').replace("import {platformApiBaseUrl as baseUrl} from '../config/env';","const baseUrl='/api/v1/platform';");
 const js=ts.transpileModule(code,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;const m={exports:{}};
 new Function('exports','require','module',js)(m.exports,n=>{if(imports[n])return imports[n];throw new Error('unexpected import '+n);},m);return m.exports;}
let n=0;const test=async(name,fn)=>{await fn();n++;console.log('PASS '+name);};
const tick=()=>new Promise(r=>setTimeout(r,5));

// A shared "localStorage" for two tabs and a serializing Web Lock (like navigator.locks).
function sharedLock(){let chain=Promise.resolve();return {request:(name,cb)=>{const run=chain.then(cb);chain=run.catch(()=>{});return run;}};}

(async()=>{
 const {createRefreshCoordinator}=load('core/auth/refreshCoordinator.ts');

 await test('single-flight: concurrent refresh calls in one tab make ONE network call',async()=>{
  let stored='rt-0',calls=[];
  const c=createRefreshCoordinator({readToken:()=>stored,writeToken:t=>stored=t,refresh:async t=>{calls.push(t);await tick();return {access_token:'at-1',refresh_token:'rt-1',expires_in:900};},locks:null});
  const results=await Promise.all([c.refresh(),c.refresh(),c.refresh(),c.refresh()]);
  assert.equal(calls.length,1);assert.deepEqual(calls,['rt-0']);assert(results.every(r=>r.access_token==='at-1'));assert.equal(stored,'rt-1');assert.equal(c.pending,false);});

 await test('cross-tab: two tabs refreshing at once never reuse the same refresh token',async()=>{
  let stored='rt-0';const used=[];const lock=sharedLock();let seq=0;
  const server=async t=>{used.push(t);await tick();if(t!==stored)throw Object.assign(new Error('rotated token reused'),{status:401});seq++;return {access_token:'at-'+seq,refresh_token:'rt-'+seq,expires_in:900};};
  const tabA=createRefreshCoordinator({readToken:()=>stored,writeToken:t=>stored=t,refresh:server,locks:lock});
  const tabB=createRefreshCoordinator({readToken:()=>stored,writeToken:t=>stored=t,refresh:server,locks:lock});
  const [a,b]=await Promise.all([tabA.refresh(),tabB.refresh()]);
  assert.deepEqual(used,['rt-0','rt-1'],'second tab must read the rotated token inside the lock');
  assert.equal(new Set(used).size,used.length);assert.equal(a.access_token,'at-1');assert.equal(b.access_token,'at-2');assert.equal(stored,'rt-2');});

 await test('refresh failure propagates and releases the in-flight slot',async()=>{
  const c=createRefreshCoordinator({readToken:()=>'rt',writeToken:()=>{},refresh:async()=>{throw new Error('invalid_refresh');},locks:null});
  await assert.rejects(()=>c.refresh(),/invalid_refresh/);assert.equal(c.pending,false);
  const empty=createRefreshCoordinator({readToken:()=>null,writeToken:()=>{},refresh:async()=>({}),locks:null});await assert.rejects(()=>empty.refresh(),/no_refresh_token/);
  const bad=createRefreshCoordinator({readToken:()=>'rt',writeToken:()=>{},refresh:async()=>({access_token:'x'}),locks:null});await assert.rejects(()=>bad.refresh(),/invalid_refresh_response/);});

 await test('storage: remember → localStorage, otherwise sessionStorage; clear removes both',async()=>{
  const mk=()=>{const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),m};};
  const L=mk(),S=mk();global.window={localStorage:L,sessionStorage:S};
  const st=load('core/auth/tokenStore.ts');
  st.saveRefreshToken('r1',true);assert.equal(L.m.get(st.REFRESH_KEY),'r1');assert(!S.m.has(st.REFRESH_KEY));assert.deepEqual(st.loadRefreshToken(),{token:'r1',remember:true});
  st.saveRefreshToken('r2',false);assert.equal(S.m.get(st.REFRESH_KEY),'r2');assert(!L.m.has(st.REFRESH_KEY),'switching to session-only removes the remembered token');assert.deepEqual(st.loadRefreshToken(),{token:'r2',remember:false});
  st.clearRefreshToken();assert.equal(st.loadRefreshToken(),null);
  global.window={get localStorage(){throw new Error('blocked');},get sessionStorage(){throw new Error('blocked');}};st.saveRefreshToken('x',true);assert.equal(st.loadRefreshToken(),null);st.clearRefreshToken();
  // The access token is never written by the store.
  assert(!/access_token/.test(fs.readFileSync(path.join(src,'core/auth/tokenStore.ts'),'utf8').replace(/\/\*[\s\S]*?\*\//,'')));});

 await test('apiClient: 401 → one refresh → one retry; second 401 ends the session',async()=>{
  const expired=[];global.window={dispatchEvent:e=>{expired.push(e.accessToken);return true;}};
  const c=load('core/api/apiClient.ts');const seen=[];
  global.fetch=async(url,init)=>{const auth=init.headers.get('Authorization');seen.push(auth);return auth==='Bearer fresh'?new Response(JSON.stringify({success:true,data:{ok:1}}),{status:200}):new Response(JSON.stringify({success:false,error:{code:'unauthenticated',message:'x'}}),{status:401});};
  let refreshes=0;c.setAuthRefresher(async stale=>{refreshes++;assert.equal(stale,'old');return 'fresh';});
  assert.deepEqual(await c.requestPlatform('/plans',{accessToken:'old'}),{ok:1});assert.deepEqual(seen,['Bearer old','Bearer fresh']);assert.equal(refreshes,1);assert.deepEqual(expired,[]);
  seen.length=0;refreshes=0;c.setAuthRefresher(async()=>{refreshes++;return 'still-bad';});
  await assert.rejects(()=>c.requestPlatform('/plans',{accessToken:'old'}),e=>e.status===401);assert.equal(refreshes,1,'never refreshes twice for one request');assert.equal(seen.length,2);assert.deepEqual(expired,['still-bad']);
  expired.length=0;c.setAuthRefresher(async()=>null);await assert.rejects(()=>c.requestPlatform('/plans',{accessToken:'old'}));assert.deepEqual(expired,['old'],'failed refresh ends the session');
  c.setAuthRefresher(null);});

 await test('login sends remember_me from the checkbox; refresh body is {refresh_token}',async()=>{
  const calls=[];const svc=load('core/api/platform.service.ts',{'./apiClient':{requestPlatform:async(p,o)=>{calls.push([p,o]);return {};}}}).platformService;
  await svc.login('user','password1',false);await svc.login('user','password1',true);await svc.refresh('rt-9');
  assert.equal(JSON.parse(calls[0][1].body).remember_me,false);assert.equal(JSON.parse(calls[1][1].body).remember_me,true);
  assert.equal(calls[2][0],'/auth/refresh');assert.equal(calls[2][1].method,'POST');assert.deepEqual(JSON.parse(calls[2][1].body),{refresh_token:'rt-9'});assert(!calls[2][1].accessToken);});

 console.log('TOTAL '+n+' PASSED');
})().catch(e=>{console.error(e);process.exitCode=1;});
