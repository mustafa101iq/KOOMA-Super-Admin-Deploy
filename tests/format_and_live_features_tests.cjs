const fs=require('fs'),assert=require('assert/strict'),ts=require('../node_modules/typescript'),{createRequire}=require('module'),path=require('path');
const appRequire=createRequire(path.resolve(__dirname,'../package.json'));const src=path.join(__dirname,'../src');
const cache=new Map();
function load(rel,imports={}){rel=rel.split(path.sep).join('/');const key=rel+JSON.stringify(Object.keys(imports));if(cache.has(key))return cache.get(key);
 const source=fs.readFileSync(path.join(src,rel),'utf8').replace("import {platformApiBaseUrl as baseUrl} from '../config/env';","const baseUrl='/api/v1/platform';");
 const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;const m={exports:{}};cache.set(key,m.exports);
 new Function('exports','require','module',js)(m.exports,n=>{if(imports[n])return imports[n];if(!n.startsWith('.'))return n.endsWith('.css')?{}:appRequire(n);const base=path.resolve(src,path.dirname(rel),n);const ext=['.ts','.tsx','/index.ts'].find(e=>fs.existsSync(base+e));if(!ext)throw new Error('cannot resolve '+n+' from '+rel);return load(path.relative(src,base+ext),imports);},m);
 return m.exports;}
let n=0;const test=async(name,fn)=>{await fn();n++;console.log('PASS '+name);};
const strip=s=>s.replace(/[⁦-⁩]/g,'');
(async()=>{
 const f=load('shared/format/format.ts');
 await test('thousands separators',()=>{assert.equal(f.formatNumber(1250000),'1,250,000');assert.equal(f.formatNumber('1250000'),'1,250,000');assert.equal(f.formatNumber(null),'—');assert.equal(f.formatNumber(NaN),'—');assert.equal(f.formatNumber(-0),'0');});
 await test('count truncates and handles Arabic-Indic digits',()=>{assert.equal(f.formatCount(1999.9),'1,999');assert.equal(f.formatCount('١٢٣٤٥'),'12,345');assert.equal(f.toNumber('١٬٢٥٠'),1250);assert.equal(f.toLatinDigits('۰۷۷۰'),'0770');});
 await test('money: number first, currency after, RTL-isolated',()=>{const m=f.formatMoney(350000);assert.equal(m[0],'⁧');assert.equal(m.at(-1),'⁩');assert.equal(strip(m),'350,000 د.ع');assert.equal(f.formatMoneyPlain(1500000),'1,500,000 د.ع');assert.equal(f.formatMoney(undefined),'—');assert.deepEqual(f.moneyParts(2500),{amount:'2,500',currency:'د.ع'});});
 await test('legacy formatIqd delegates to the central service',()=>{const money=load('core/money.ts');assert.equal(money.formatIqd(350000),f.formatMoney(350000));});
 await test('percent, ratio and dates',()=>{assert.equal(f.formatPercent(45.4),'45%');assert.equal(f.formatPercent(12.345,{digits:1}),'12.3%');assert.equal(strip(f.formatRatio(1250,5000)),'1,250 / 5,000');assert.equal(f.formatDate('2026-11-20'),'2026-11-20');assert.equal(f.formatDate('nope'),'—');assert.match(f.formatDateTime('2026-11-20T10:05:00'),/^2026-11-20 \d{2}:05$/);});
 await test('number input helpers: sanitize, group, caret',()=>{assert.equal(f.sanitizeDigits('٠٠١٢a3,4'),'1234');assert.equal(f.sanitizeDigits('0'),'0');assert.equal(f.sanitizeDigits('12345678901234567890',10),'1234567890');assert.equal(f.groupDigits('1000000'),'1,000,000');assert.equal(f.digitsBefore('1,234,5',4),3);assert.equal(f.caretForDigitIndex('1,234,567',4),5);assert.equal(f.caretForDigitIndex('1,234',0),0);assert.equal(f.formatInputValue(0,true),'');assert.equal(f.formatInputValue(0),'0');assert.equal(f.formatInputValue(1500000),'1,500,000');assert.equal(f.formatInputValue(NaN),'');});
 const React=appRequire('react'),render=appRequire('react-dom/server').renderToStaticMarkup;
 await test('NumberInput renders grouped value, right-aligned LTR digits',()=>{const {NumberInput}=load('shared/format/NumberInput.tsx');const html=render(React.createElement(NumberInput,{value:1500000,onValueChange:()=>{},suffix:'د.ع'}));assert(html.includes('value="1,500,000"'));assert(html.includes('inputMode="numeric"'));assert(html.includes('dir="ltr"'));assert(html.includes('kf-number-input'));assert(html.includes('د.ع'));});
 await test('Money component forces RTL order and isolates digits',()=>{const {Money}=load('shared/format/components.tsx');const html=render(React.createElement('div',{dir:'ltr'},React.createElement(Money,{value:350000})));assert.match(html,/<span class="kf-money" dir="rtl"><bdi dir="ltr" class="kf-num">350,000<\/bdi> <span class="kf-cur">د.ع<\/span><\/span>/);});

 const calls=[];const req={requestPlatform:async(...a)=>{calls.push(a);return [];}};
 const live=load('core/api/features.live.ts',{'./apiClient':req});
 await live.invoicesApi.list('t',2,50);await live.invoicesApi.get('t','a/b');await live.invoicesApi.recordPayment('t','inv1',{amount:1500000,method:'cash',reference:null,paid_at:'2026-11-20T09:00:00.000Z',idempotency_key:'k1'});
 await live.notificationsApi.list('t');await live.notificationsApi.summary('t');await live.notificationsApi.markRead('t','n1');await live.notificationsApi.markAllRead('t');
 await live.supportApi.list('t');await live.supportApi.summary('t');await live.supportApi.get('t','s1');await live.supportApi.update('t','s1',{status:'closed'});await live.supportApi.reply('t','s1','شكراً');
 await test('invoice endpoints and plain numeric payment body',()=>{assert.equal(calls[0][0],'/invoices?page=2&per_page=50');assert.equal(calls[1][0],'/invoices/a%2Fb');assert.equal(calls[2][0],'/invoices/inv1/payments');assert.equal(calls[2][1].method,'POST');const body=JSON.parse(calls[2][1].body);assert.equal(body.amount,1500000);assert.equal(typeof body.amount,'number');assert.equal(body.idempotency_key,'k1');assert.equal(calls[0][1].accessToken,'t');});
 await test('notification endpoints use deployed methods',()=>{assert.equal(calls[3][0],'/notifications?page=1&per_page=30');assert.equal(calls[4][0],'/notifications/summary');assert.equal(calls[5][0],'/notifications/n1/read');assert.equal(calls[5][1].method,'PATCH');assert.equal(calls[6][0],'/notifications/read-all');assert.equal(calls[6][1].method,'POST');});
 await test('support endpoints use deployed methods',()=>{assert.equal(calls[7][0],'/support/tickets?page=1&per_page=50');assert.equal(calls[8][0],'/support/tickets/summary');assert.equal(calls[9][0],'/support/tickets/s1');assert.equal(calls[10][1].method,'PATCH');assert.deepEqual(JSON.parse(calls[10][1].body),{status:'closed'});assert.equal(calls[11][0],'/support/tickets/s1/messages');assert.deepEqual(JSON.parse(calls[11][1].body),{body:'شكراً'});});

 const inv=load('modules/payments/models/invoice.normalize.ts');const now=Date.parse('2026-11-20T00:00:00Z');
 await test('invoice normalizer tolerates wrappers, aliases and garbage',()=>{
  assert.deepEqual(inv.normalizeInvoices(null),[]);assert.deepEqual(inv.normalizeInvoices('x'),[]);assert.deepEqual(inv.normalizeInvoices({items:[null,5,'a']}),[]);
  const [a,b,c]=inv.normalizeInvoices({items:[{id:'1',invoice_number:'INV-1',tenant:{id:'t1',name:'شبكة النور'},total:'350,000',paid_amount:0,status:'unpaid',due_date:'2026-11-01'},{id:'2',company_name:'الفرات',amount:750000,status:'PAID'},{id:'3',amount:100,state:'partially-paid',payments:[{id:'p',amount:40,method:'cash'}]}]},now);
  assert.equal(a.number,'INV-1');assert.equal(a.tenantName,'شبكة النور');assert.equal(a.amount,350000);assert.equal(a.status,'overdue');assert.equal(a.balance,350000);
  assert.equal(b.status,'paid');assert.equal(b.tenantName,'الفرات');assert.equal(c.status,'partial');assert.equal(c.paidAmount,40);assert.equal(c.balance,60);
  const t=inv.invoiceTotals([a,b,c]);assert.equal(t.count,3);assert.equal(t.paid,750040);assert.equal(t.outstanding,350060);assert.equal(t.overdue,1);
  assert.equal(inv.normalizeInvoice({data:{id:'9',amount:5,status:'weird'}}).status,'unknown');});
 const notif=load('modules/notifications/models/notification.normalize.ts');
 await test('notification normalizer: read flags, targets, unread summary',()=>{const [x,y]=notif.normalizeNotifications({data:[{id:'a',title:'فاتورة',message:'متأخرة',is_read:false,created_at:'2026-11-19',kind:'invoice_overdue'},{id:'b',body:'x',read_at:'2026-11-18',target:{kind:'ticket'}}]});assert.equal(x.read_at,null);assert.equal(x.body,'متأخرة');assert.equal(x.target,'payments');assert.equal(y.title,'إشعار');assert.equal(y.target,'support');assert.deepEqual(notif.normalizeNotifications(undefined),[]);assert.equal(notif.normalizeUnreadCount({unread_count:3}),3);assert.equal(notif.normalizeUnreadCount({unread:'7'}),7);assert.equal(notif.normalizeUnreadCount(4),4);assert.equal(notif.normalizeUnreadCount('x'),null);});
 const tk=load('modules/support/models/ticket.normalize.ts');const sumG=x=>{const {byState,...r}=tk.normalizeTicketSummary(x);return r;};
 await test('ticket normalizer and summary shapes',()=>{const [t]=tk.normalizeTickets([{id:'s1',title:'دخول',company:{name:'دجلة'},status:'in_progress',priority:'urgent',messages:[{id:'m',body:'مرحبا',author_type:'platform',author:{name:'سارة'}}]}]);assert.equal(t.subject,'دخول');assert.equal(t.tenantName,'دجلة');assert.equal(t.status,'progress');assert.equal(t.priority,'high');assert.equal(t.messages[0].fromPlatform,true);assert.equal(t.messages[0].author,'سارة');
  assert.deepEqual(sumG({open:2,in_progress:1,resolved:4}),{total:7,open:2,progress:1,closed:4});assert.deepEqual(sumG({by_status:{new:1,closed:2},total:3}),{total:3,open:1,progress:null,closed:2});assert.deepEqual(sumG([{status:'open',count:5}]),{total:5,open:5,progress:null,closed:null});assert.deepEqual(sumG(null),{total:null,open:null,progress:null,closed:null});assert.deepEqual(tk.normalizeTickets({tickets:'bad'}),[]);});
 const an=load('modules/announcements/models/announcement.normalize.ts');
 await test('announcement normalizer maps aliases and never throws',()=>{const [x]=an.normalizeAnnouncements({items:[{id:1,subject:'تنبيه',message:'نص التعميم',created_at:'2026-11-01',recipients_count:'12'}]});assert.equal(x.id,'1');assert.equal(x.title,'تنبيه');assert.equal(x.body,'نص التعميم');assert.equal(x.recipients,12);assert.equal(x.date,'2026-11-01');assert.deepEqual(an.normalizeAnnouncements({error:'x'}),[]);});
 const cp=load('shared/api/collectPages.ts');
 await test('paged reads stop on short page or ignored paging',async()=>{let pages=[];let r=await cp.collectPages(async p=>{pages.push(p);return p<3?Array.from({length:2},(_,i)=>({id:`${p}-${i}`})):[{id:'3-0'}];},x=>x,{perPage:2});assert.deepEqual(pages,[1,2,3]);assert.equal(r.items.length,5);pages=[];r=await cp.collectPages(async p=>{pages.push(p);return [{id:'a'},{id:'b'}];},x=>x,{perPage:2});assert.deepEqual(pages,[1,2]);assert.equal(r.items.length,2);});
 const {PlatformApiError}=load('core/api/apiClient.ts');const er=load('shared/api/errors.ts');
 await test('API errors map to clear Arabic states',()=>{assert.equal(er.describeApiError(new PlatformApiError(404,'endpoint_unavailable','x')).title,'الخدمة غير متاحة في الخادم بعد');assert.equal(er.describeApiError(new PlatformApiError(403,'forbidden','x')).kind,'forbidden');assert.equal(er.describeApiError(new PlatformApiError(401,'unauthenticated','x')).kind,'unauthenticated');assert.equal(er.describeApiError(new PlatformApiError(422,'validation_failed','المبلغ مطلوب')).message,'المبلغ مطلوب');assert.equal(er.describeApiError(new Error('boom')).message,'boom');});
 await test('notification center with live adapter shows no pending placeholder',()=>{const {NotificationsCenter}=load('modules/notifications/ui/NotificationsCenter.tsx');const html=render(React.createElement(NotificationsCenter,{onClose:()=>{},onNavigate:()=>{},adapter:{list:async()=>({items:[],unread_count:0}),markRead:async()=>{}}}));assert(!html.includes('Backend Pending'));assert(html.includes('مركز إشعارات إدارة المنصة'));});
 // Real response shapes observed on the deployed backend (2026-11-20), values replaced with fixtures.
 await test('live support shape: code, waiting_tenant/resolved, platform_user author',()=>{const [t]=tk.normalizeTickets({data:[{id:'s',tenant_id:'t',tenant_name:'شركة',code:'PS-202611-0004',subject:'x',status:'waiting_tenant',priority:'normal',created_by_type:'tenant_user',created_by_id:'u',created_at:'2026-11-18T08:00:00Z',updated_at:'2026-11-18T09:00:00Z'}],meta:{page:1,per_page:50,total:1}});assert.equal(t.number,'PS-202611-0004');assert.equal(t.status,'progress');assert.equal(tk.ticketDisplayStatus(t),'بانتظار رد الشركة');assert.equal(t.priority,'medium');
  const d=tk.normalizeTicket({id:'s',subject:'x',status:'resolved',messages:[{id:'1',author_type:'tenant_user',author_name:'a',body:'b',created_at:'2026-11-18'},{id:'2',author_type:'platform_user',author_name:'c',body:'d',created_at:'2026-11-19'}]});assert.equal(d.status,'closed');assert.equal(tk.ticketDisplayStatus(d),'محلولة');assert.deepEqual(d.messages.map(m=>m.fromPlatform),[false,true]);
  assert.deepEqual(sumG({open:3,in_progress:1,waiting_tenant:2,resolved:1,closed:0,total:7}),{total:7,open:3,progress:3,closed:1});});
 await test('live announcement shape: all_tenants/tenant_ids, no recipients',()=>{const [a,b]=an.normalizeAnnouncements({data:[{id:'1',title:'t',body:'b',status:'published',all_tenants:true,tenant_ids:[],created_by_name:'n',published_at:'2026-11-20T10:00:00Z',created_at:'2026-11-20T09:00:00Z'},{id:'2',title:'t',body:'b',status:'draft',all_tenants:false,tenant_ids:['x','y']}],meta:{page:1,per_page:20,total:2}});assert.equal(a.audience,'جميع الشركات');assert.equal(a.recipients,null);assert.equal(a.author,'n');assert.equal(a.date,'2026-11-20T10:00:00Z');assert.equal(b.audience,'2 شركة محددة');assert.deepEqual(b.tenantIds,['x','y']);});
 const act=load('modules/activity/models/activity.normalize.ts');
 await test('live activity shape: title/subtitle shown, codes not used as headings',()=>{const [x]=act.normalizeActivity([{id:'1',tenant_id:'t',tenant_name:'شركة',actor_type:'user',actor_id:'a',actor_name:'مالك',action:'subscriber',kind:'subscriber',title:'أُضيف مشترك جديد',subtitle:'باقة 25 ميگا',subject_type:'subscriber',subject_id:'s',created_at:'2026-11-19'}]);assert.equal(x.action,'أُضيف مشترك جديد');assert.equal(x.detail,'باقة 25 ميگا');assert.equal(x.actor,'مالك');assert.equal(x.subject,'شركة');const [y]=act.normalizeActivity([{id:'2',action:'renewal'}]);assert.equal(y.action,'التجديد');});
 const actCtl=load('modules/activity/controllers/useLiveActivityController.ts',{'../../../core/api/apiClient':load('core/api/apiClient.ts'),'../../../shared/hooks/useFeatureService':{useFeatureService:()=>({})},react:{useCallback:f=>f,useEffect:()=>{},useState:v=>[v,()=>{}]}});
 await test('activity reads all server pages, falls back if paging rejected',async()=>{const seen=[];const rows=await actCtl.loadAllActivity(async(p,n)=>{seen.push([p,n]);return {data:Array.from({length:p===1?100:30},(_,i)=>({id:`${p}-${i}`,title:'x'}))};},async()=>{throw new Error('no');});assert.equal(rows.length,130);assert.deepEqual(seen,[[1,100],[2,100]]);
  const {PlatformApiError:E}=load('core/api/apiClient.ts');const fb=await actCtl.loadAllActivity(async()=>{throw new E(422,'validation_failed','bad');},async()=>[{id:'only',title:'t'}]);assert.equal(fb.length,1);});
 const ir=load('modules/payments/models/invoice.request.ts');const swagger=require('../docs/swagger-platform.snapshot.json');const schema=swagger.components.schemas.CreatePlatformInvoiceRequest;
 await test('invoice create body is FLAT CreatePlatformInvoiceRequest (no "request" wrapper)',async()=>{
  const tenant='3f1c2b7e-0d4a-4c1e-9b2a-1234567890ab';
  const r=ir.buildCreateInvoiceRequest({tenantId:tenant,amount:1000,dueAt:'2026-11-24',periodStart:'2026-11-21',periodEnd:'2026-11-24',note:' Integration test ',issue:true});
  assert(r.ok);assert(!('request' in r.request));
  for(const k of Object.keys(r.request))assert(k in schema.properties,'unknown field '+k);
  for(const k of schema.required)assert(k in r.request,'missing required '+k);
  assert.equal(typeof r.request.amount,'number');assert(r.request.amount>=schema.properties.amount.minimum&&r.request.amount<=schema.properties.amount.maximum);
  assert.deepEqual(r.request,{tenant_id:tenant,amount:1000,issue:true,due_at:'2026-11-24',period_start:'2026-11-21',period_end:'2026-11-24',note:'Integration test'});
  const minimal=ir.buildCreateInvoiceRequest({tenantId:tenant,amount:5,dueAt:'',periodStart:'',periodEnd:'',note:'',issue:false});assert.deepEqual(minimal.request,{tenant_id:tenant,amount:5,issue:false});
  for(const bad of [{amount:0},{amount:null},{amount:2147483648},{tenantId:'PUT_REAL_TENANT_UUID_HERE'},{periodStart:'2026-11-24',periodEnd:'2026-11-21'},{note:'x'.repeat(501)}]){const v=ir.buildCreateInvoiceRequest({tenantId:tenant,amount:1000,dueAt:'',periodStart:'',periodEnd:'',note:'',issue:true,...bad});assert(!v.ok,'should reject '+JSON.stringify(bad).slice(0,60));}
  await live.invoicesApi.create('t',r.request);const sent=[calls.at(-1)];
  assert.equal(sent[0][0],'/invoices');assert.equal(sent[0][1].method,'POST');const body=JSON.parse(sent[0][1].body);assert(!('request' in body));assert.equal(body.amount,1000);assert.equal(body.tenant_id,tenant);});
 await test('payment: Idempotency-Key header, backend methods, no future paid_at, clear 5xx',async()=>{
  await live.invoicesApi.recordPayment('t','inv9',{amount:100000,method:'cash',reference:'44',paid_at:'2026-11-22T09:00:00.000Z',idempotency_key:'key-1'});const last=calls.at(-1);
  assert.equal(last[1].headers['Idempotency-Key'],'key-1');assert.equal(JSON.parse(last[1].body).idempotency_key,'key-1');
  const ctl=load('modules/payments/controllers/useInvoicesController.ts',{'../../../core/api/apiClient':load('core/api/apiClient.ts'),'../../../shared/hooks/useFeatureService':{useFeatureService:()=>({})},react:{useCallback:f=>f,useEffect:()=>{},useMemo:f=>f(),useRef:v=>({current:v}),useState:v=>[v,()=>{}]}});
  assert.deepEqual(Object.keys(ctl.paymentMethodLabel).sort(),['bank_card','cash','other','transfer','zain_cash']);
  const pr=load('modules/payments/models/payment.rules.ts',{'../../../core/api/apiClient':load('core/api/apiClient.ts')});const now=new Date('2026-11-22T08:30:00');assert.equal(pr.paidAtFor('2026-11-22',now),undefined);assert.equal(pr.paidAtFor('2026-11-30',now),undefined);assert.equal(pr.paidAtFor('2026-11-20',now),new Date('2026-11-20T12:00:00').toISOString());
  const {PlatformApiError:E}=load('core/api/apiClient.ts');const v=er.describeApiError(new E(500,'server_error','حدث خطأ غير متوقع'));assert.match(v.title,/HTTP 500/);assert.match(v.message,/server_error/);});
 await test('payment rules: payable statuses, idempotency key rotation, error codes',()=>{
  const {PlatformApiError:E}=load('core/api/apiClient.ts');const pr=load('modules/payments/models/payment.rules.ts',{'../../../core/api/apiClient':load('core/api/apiClient.ts')});
  for(const s of ['issued','partially_paid'])assert(pr.isPayable(s));for(const s of ['draft','paid','void','overdue','pending',''])assert(!pr.isPayable(s),s);assert(pr.isIssuable('draft'));assert(!pr.isIssuable('issued'));
  let i=0;const k=new pr.IdempotencyKeys(()=>'k'+(++i));k.reset();const a=pr.bodySignature({amount:100,method:'cash',reference:null});
  assert.equal(k.keyFor(a),'k1');assert.equal(k.keyFor(a),'k1','pure retry keeps the key');
  const b=pr.bodySignature({amount:200,method:'cash',reference:null});assert.equal(k.keyFor(b),'k2','changed body gets a new key');assert.equal(k.keyFor(b),'k2');k.rotate();assert.equal(k.keyFor(b),'k3','conflict rotates');
  const d=(code,status,details)=>pr.describePaymentError(new E(status,code,'x',details));
  assert.equal(d('invoice_not_payable',422).action,'issue-first');assert.match(d('invoice_not_payable',422).message,/أصدر الفاتورة أولاً/);
  assert.equal(d('invoice_already_paid',409).action,'reload');assert.equal(d('invoice_cancelled',409).action,'reload');
  assert.match(d('amount_exceeds_balance',422,{remaining_balance:300000}).message,/300,000 د.ع/);assert.equal(d('idempotency_conflict',409).action,'rotate-key');
  assert.match(d('invalid_payment_method',422).message,/طريقة الدفع/);assert.match(d('forbidden',403).message,/managePlatformBilling/);assert.equal(d('validation_error',422).message,'x');
  assert.equal(pr.describePaymentError(new E(500,'server_error','boom')),null);assert.equal(pr.describePaymentError(new Error('x')),null);});
 await test('invoice issue uses PATCH {"status":"issued"} and payment can omit paid_at',async()=>{await live.invoicesApi.update('t','inv7',{status:'issued'});let last=calls.at(-1);assert.equal(last[0],'/invoices/inv7');assert.equal(last[1].method,'PATCH');assert.deepEqual(JSON.parse(last[1].body),{status:'issued'});
  await live.invoicesApi.recordPayment('t','inv7',{amount:5,method:'cash',reference:null,idempotency_key:'k9'});last=calls.at(-1);assert(!('paid_at' in JSON.parse(last[1].body)));assert.equal(last[1].headers['Idempotency-Key'],'k9');});
 await test('audit-log normalizer: aliases, nested actor/target, result mapping, garbage',()=>{
  const au=load('modules/activity/models/audit.normalize.ts');
  const [a,b]=au.normalizeAuditLogs({data:[{id:'1',occurred_at:'2026-11-23T08:00:00Z',actor:{id:'u1',name:'مدير'},action:'tenant.suspend',target:{type:'tenant',id:'t1',name:'شبكة'},result:'success',ip_address:'10.0.0.1',details:{reason:'x'}},{log_id:'2',user_name:'موظف',event:'login',outcome:'denied'}],meta:{total:2}});
  assert.equal(a.actor,'مدير');assert.equal(a.actorId,'u1');assert.equal(a.action,'tenant.suspend');assert.equal(a.target,'شبكة');assert.equal(a.targetType,'tenant');assert.equal(a.result,'success');assert.equal(a.ip,'10.0.0.1');assert.equal(a.detail,'{"reason":"x"}');
  assert.equal(b.id,'2');assert.equal(b.actor,'موظف');assert.equal(b.result,'failure');assert.deepEqual(au.normalizeAuditLogs('x'),[]);assert.deepEqual(au.normalizeAuditLogs({items:[null,1]}),[]);});
 await test('app-version: list/map shapes and UpdateAgentAppVersionConfigRequest validation',()=>{
  const av=load('modules/settings/models/appVersion.normalize.ts');
  const list=av.normalizeAppVersions({data:[{platform:'android',latest_version:'1.4.2',min_supported_version:'1.2.0',store_url:'https://x',changelog:['a','',null]}]});assert.equal(list[0].platform,'android');assert.deepEqual(list[0].changelog,['a']);
  const map=av.normalizeAppVersions({android:{latest_version:'2.0.0'},ios:{latest_version:'2.1.0'}});assert.deepEqual(map.map(x=>x.platform),['android','ios']);
  assert.equal(av.normalizeAppVersions({latest_version:'3.0.0',platform:'android'}).length,1);assert.deepEqual(av.normalizeAppVersions(null),[]);
  const ok=av.buildAppVersionRequest({latest:'1.4.2',min:'1.2.0',storeUrl:'https://play.google.com/x',title:'',message:'',inApp:true,softDays:7,changelog:'fix a\n\nfix b'});
  assert(ok.ok);assert.deepEqual(ok.request,{latest_version:'1.4.2',min_supported_version:'1.2.0',store_url:'https://play.google.com/x',title:null,message:null,android_in_app_update:true,soft_force_days_remaining:7,changelog:['fix a','fix b']});
  for(const bad of [{latest:'x'},{min:'2.0.0'},{storeUrl:'play.google.com'},{softDays:400}])assert(!av.buildAppVersionRequest({latest:'1.4.2',min:'1.2.0',storeUrl:'https://x.y',title:'',message:'',inApp:false,softDays:null,changelog:'',...bad}).ok,JSON.stringify(bad));});
 await test('subscription/stats normalizers and changed-fields-only PATCH',()=>{
  const sm=load('modules/companies/models/subscription.normalize.ts');
  const s=sm.normalizeSubscription({data:{tenant_id:'t',plan_id:'pro',plan_name:'Pro',status:'active',monthly_price:350000,subscriber_limit:2500,tower_limit:20,subscribers_used:100,towers_used:3,starts_at:'2026-10-01',ends_at:'2026-12-01T00:00:00Z'}});
  assert.equal(s.planName,'Pro');assert.equal(s.monthlyPrice,350000);assert.equal(s.endsAt.slice(0,10),'2026-12-01');
  const st=sm.normalizeTenantStats({staff_count:4,remaining_days:8,subscription_status:'active',usage:{subscribers_percent:4,towers_percent:15}});assert.equal(st.staffCount,4);assert.equal(st.towersPercent,15);
  const d=sm.subscriptionDraftFrom(s);assert(!sm.buildSubscriptionPatch(d,s).ok,'no change → no request');
  const p=sm.buildSubscriptionPatch({...d,endsAt:'2027-01-01',note:' تمديد '},s);assert.deepEqual(p.patch,{ends_at:'2027-01-01',note:'تمديد'});
  assert.deepEqual(sm.buildSubscriptionPatch({...d,planId:'business',status:'trial'},s).patch,{plan_id:'business',status:'trial'});assert.equal(sm.normalizeSubscription('x'),null);});
 await test('invoice edit/cancel: editable only draft/issued without payments; changed fields only',()=>{
  const ir2=load('modules/payments/models/invoice.request.ts');
  assert(ir2.isEditableInvoice({rawStatus:'draft',paidAmount:0,payments:[]}));assert(ir2.isEditableInvoice({rawStatus:'issued',paidAmount:null,payments:[]}));
  assert(!ir2.isEditableInvoice({rawStatus:'issued',paidAmount:100,payments:[]}));assert(!ir2.isEditableInvoice({rawStatus:'partially_paid',paidAmount:0,payments:[]}));assert(!ir2.isEditableInvoice({rawStatus:'void',paidAmount:0,payments:[]}));
  const x={amount:400000,dueAt:'2026-11-21T00:00:00Z',periodStart:'2026-11-01',periodEnd:'2026-11-30',note:'a'};
  assert(!ir2.buildUpdateInvoiceRequest({amount:400000,dueAt:'2026-11-21',periodStart:'2026-11-01',periodEnd:'2026-11-30',note:'a'},x).ok);
  assert.deepEqual(ir2.buildUpdateInvoiceRequest({amount:450000,dueAt:'2026-11-28',periodStart:'2026-11-01',periodEnd:'2026-11-30',note:'a'},x).request,{amount:450000,due_at:'2026-11-28'});
  assert(!ir2.buildUpdateInvoiceRequest({amount:0,dueAt:'2026-11-21',periodStart:'',periodEnd:'',note:'a'},x).ok);assert.equal(ir2.VOID_STATUS,'void');});
 await test('support create + growth normalizer',()=>{
  const tr=load('modules/support/models/ticket.request.ts');const U2='3f1c2b7e-0d4a-4c1e-9b2a-1234567890ab';
  assert.deepEqual(tr.buildCreateTicketRequest({tenantId:U2,subject:' موضوع التذكرة ',body:' نص ',priority:'urgent'}).request,{tenant_id:U2,subject:'موضوع التذكرة',body:'نص',priority:'urgent'});
  assert(!tr.buildCreateTicketRequest({tenantId:'x',subject:'abcd',body:'xx',priority:'low'}).ok);assert(!tr.buildCreateTicketRequest({tenantId:U2,subject:'a',body:'xx',priority:'low'}).ok);assert(!tr.buildCreateTicketRequest({tenantId:U2,subject:'abcd',body:'',priority:'low'}).ok);
  const tg=load('modules/dashboard/models/tenantGrowth.normalize.ts');
  assert.deepEqual(tg.normalizeTenantGrowth({data:{rows:[{label:'W1',from:'2026-11-01',to:'2026-11-07',new_tenants:3},{from:'2026-11-08',new_tenants:'2'}]}}),[{label:'W1',from:'2026-11-01',to:'2026-11-07',count:3},{label:'2026-11-08',from:'2026-11-08',to:'',count:2}]);
  assert.deepEqual(tg.normalizeTenantGrowth(null),[]);});
 console.log('TOTAL '+n+' PASSED');
})().catch(e=>{console.error(e);process.exitCode=1;});
