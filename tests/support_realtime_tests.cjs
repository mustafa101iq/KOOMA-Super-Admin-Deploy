// Phase C: support-tickets realtime service against a fake SignalR connection.
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),ts=require('../node_modules/typescript');
const src=path.join(__dirname,'../src');const cache=new Map();
function load(rel){rel=rel.split(path.sep).join('/');if(cache.has(rel))return cache.get(rel);const code=fs.readFileSync(path.join(src,rel),'utf8');
 const js=ts.transpileModule(code,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;const m={exports:{}};cache.set(rel,m.exports);
 new Function('exports','require','module',js)(m.exports,n=>{const base=path.posix.normalize(path.posix.join(path.posix.dirname(rel),n));const ext=['.ts','.tsx','/index.ts'].find(e=>fs.existsSync(path.join(src,base+e)));if(!ext)throw new Error('cannot resolve '+n);return load(base+ext);},m);return m.exports;}
let n=0;const test=async(name,fn)=>{await fn();n++;console.log('PASS '+name);};
const flush=()=>new Promise(r=>setTimeout(r,0));

function fakeHub(){const h={calls:[],handlers:{},cb:{},started:0,stopped:0,
 start:async()=>{h.started++;},stop:async()=>{h.stopped++;},invoke:async(m,...a)=>{h.calls.push(m+':'+a.join(','));},
 on:(e,f)=>{h.handlers[e]=f;},off:e=>{delete h.handlers[e];},onreconnecting:f=>h.cb.reconnecting=f,onreconnected:f=>h.cb.reconnected=f,onclose:f=>h.cb.close=f,
 emit:p=>h.handlers['support.message.created']?.(p)};return h;}
const evt=(ticket,id,status='in_progress')=>({ticket_id:ticket,ticket_status:status,ticket_updated_at:'2026-11-23T10:00:00Z',message:{id,author_type:'tenant_user',author_id:'u',author_name:'مالك',body:'نص '+id,created_at:'2026-11-23T10:00:00Z'}});

(async()=>{
 const {createSupportRealtime}=load('modules/support/services/supportRealtime.ts');
 const model=load('modules/support/models/ticket.normalize.ts');

 await test('join after open, leave on switch/close, in request order; connects lazily once',async()=>{
  const hub=fakeHub();let connects=0;const states=[];
  const rt=createSupportRealtime({connect:async()=>{connects++;return hub;},onMessage:()=>{},onState:s=>states.push(s),onResync:()=>{}});
  assert.equal(connects,0,'no connection before a ticket is opened');
  await rt.watch('A');await rt.watch('B');await rt.watch(null);
  assert.deepEqual(hub.calls,['JoinTicket:A','LeaveTicket:A','JoinTicket:B','LeaveTicket:B']);assert.equal(connects,1);assert.deepEqual(states,['connecting','connected']);
  await rt.watch('C');await rt.dispose();assert.deepEqual(hub.calls.slice(-2),['JoinTicket:C','LeaveTicket:C']);assert.equal(hub.stopped,1);});

 await test('rapid switch never joins a ticket that is no longer open',async()=>{
  const hub=fakeHub();const rt=createSupportRealtime({connect:async()=>hub,onMessage:()=>{},onState:()=>{},onResync:()=>{}});
  rt.watch('A');rt.watch('B');await rt.watch('C');assert.equal(rt.joinedTicket,'C');assert.deepEqual(hub.calls,['JoinTicket:C'],'stale A/B are never joined');});

 await test('events: only the open ticket, malformed ignored; dedupe by id',async()=>{
  const hub=fakeHub();const got=[];const rt=createSupportRealtime({connect:async()=>hub,onMessage:e=>got.push(e),onState:()=>{},onResync:()=>{}});
  await rt.watch('A');hub.emit(evt('B','m1'));hub.emit({nope:1});hub.emit(evt('A','m2','waiting_tenant'));hub.emit(evt('A','m2','waiting_tenant'));
  assert.equal(got.length,2);assert.equal(got[0].ticketId,'A');assert.equal(got[0].state,'waiting_tenant');assert.equal(got[0].message.id,'m2');
  let list=[{id:'m1',author:'x',body:'',createdAt:'',fromPlatform:false}];for(const e of got)list=model.appendMessage(list,e.message);assert.deepEqual(list.map(x=>x.id),['m1','m2'],'same id appended once');
  // REST result then hub echo of the same id → one message
  const rest=model.normalizeCreatedMessage({id:'m3',author_type:'platform_user',author_name:'فريق',body:'رد',created_at:'2026-11-23'});list=model.appendMessage(list,rest);
  hub.emit(evt('A','m3'));list=model.appendMessage(list,got.at(-1).message);assert.deepEqual(list.map(x=>x.id),['m1','m2','m3']);assert.equal(rest.fromPlatform,true);});

 await test('reconnect: re-join the open ticket AND re-fetch it (no replay)',async()=>{
  const hub=fakeHub();const resync=[],states=[];const rt=createSupportRealtime({connect:async()=>hub,onMessage:()=>{},onState:s=>states.push(s),onResync:id=>resync.push(id)});
  await rt.watch('A');hub.cb.reconnecting();assert.equal(states.at(-1),'reconnecting');assert.equal(rt.joinedTicket,null);
  hub.cb.reconnected();await flush();await flush();
  assert.deepEqual(hub.calls,['JoinTicket:A','JoinTicket:A']);assert.deepEqual(resync,['A']);assert.equal(states.at(-1),'connected');
  await rt.watch(null);hub.cb.reconnected();await flush();assert.deepEqual(resync,['A'],'nothing to resync when no ticket is open');});

 await test('hub failure degrades to REST: state disconnected, watch never throws',async()=>{
  const states=[];const rt=createSupportRealtime({connect:async()=>{throw new Error('ws blocked');},onMessage:()=>{},onState:s=>states.push(s),onResync:()=>{}});
  await rt.watch('A');assert.deepEqual(states,['connecting','disconnected']);assert.equal(rt.joinedTicket,null);
  const hub=fakeHub();hub.invoke=async()=>{throw new Error('JoinTicket forbidden');};const rt2=createSupportRealtime({connect:async()=>hub,onMessage:()=>{},onState:()=>{},onResync:()=>{}});await rt2.watch('A');assert.equal(rt2.joinedTicket,null);});

 await test('model: 5 real statuses, 4 priorities, summary by state, reply rule',async()=>{
  const [a,b]=model.normalizeTickets([{id:'1',status:'waiting_tenant',priority:'urgent'},{id:'2',status:'resolved',priority:'normal'}]);
  assert.equal(a.state,'waiting_tenant');assert.equal(a.priorityLevel,'urgent');assert.equal(b.state,'resolved');assert.equal(b.priorityLevel,'normal');
  assert.deepEqual(model.TICKET_STATES,['open','in_progress','waiting_tenant','resolved','closed']);
  const s=model.normalizeTicketSummary({open:3,in_progress:1,waiting_tenant:2,resolved:1,closed:4,total:11});assert.deepEqual(s.byState,{open:3,in_progress:1,waiting_tenant:2,resolved:1,closed:4});assert.equal(s.total,11);
  assert(model.canReplyInState('open'));assert(model.canReplyInState('waiting_tenant'));assert(!model.canReplyInState('resolved'));assert(!model.canReplyInState('closed'));
  assert.equal(model.normalizeMessageEvent({ticket_id:'A'}),null);assert.equal(model.normalizeMessageEvent(null),null);});

 console.log('TOTAL '+n+' PASSED');
})().catch(e=>{console.error(e);process.exitCode=1;});
