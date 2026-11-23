// Action items, collection report, tenant identity patch, ticket assignment fields, confirm dialog.
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),ts=require('../node_modules/typescript'),{createRequire}=require('module');
const appRequire=createRequire(path.resolve(__dirname,'../package.json'));const src=path.join(__dirname,'../src');const cache=new Map();
function load(rel){rel=rel.split(path.sep).join('/');if(cache.has(rel))return cache.get(rel);const code=fs.readFileSync(path.join(src,rel),'utf8').replace("import {platformApiBaseUrl as baseUrl} from '../config/env';","const baseUrl='/api/v1/platform';");
 const js=ts.transpileModule(code,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;const m={exports:{}};cache.set(rel,m.exports);
 new Function('exports','require','module',js)(m.exports,n=>{if(!n.startsWith('.'))return appRequire(n);const base=path.posix.normalize(path.posix.join(path.posix.dirname(rel),n));const ext=['.ts','.tsx','/index.ts'].find(e=>fs.existsSync(path.join(src,base+e)));if(!ext)throw new Error('cannot resolve '+n);return load(base+ext);},m);return m.exports;}
let n=0;const test=(name,fn)=>{fn();n++;console.log('PASS '+name);};
const NOW=new Date('2026-11-23T10:00:00');

const ai=load('modules/dashboard/models/actionItems.ts');
test('action items: overdue, expiring ≤14d, expired, upgrades, tickets; unreadable stays visible',()=>{
 const items=ai.buildActionItems({now:NOW,invoices:[{status:'overdue',balance:180000},{status:'overdue',balance:20000},{status:'paid',balance:0}],
  companies:[{expiry:'2026-11-28',subscriptionStatus:'trial'},{expiry:'2026-12-07',subscriptionStatus:'active'},{expiry:'2026-12-08',subscriptionStatus:'active'},{expiry:'2026-10-10',subscriptionStatus:'expired'},{expiry:'2026-11-25',subscriptionStatus:'cancelled'},{expiry:'2026-11-25',subscriptionStatus:'active',tenantStatus:'suspended'},{expiry:'',subscriptionStatus:'active'}],
  pendingUpgrades:2,tickets:{open:3,in_progress:1,waiting_tenant:5}});
 const by=Object.fromEntries(items.map(i=>[i.key,i]));
 assert.equal(by.overdue.count,2);assert.equal(by.overdue.amount,200000);assert.equal(by.expiring.count,2,'28 Nov and 7 Dec (14 days) but not 8 Dec');assert.equal(by.expired.count,1);
 assert.equal(by.upgrades.count,2);assert.equal(by.tickets.count,4,'waiting_tenant is waiting on the company, not on us');
 const unread=ai.buildActionItems({now:NOW,invoices:null,companies:[],pendingUpgrades:0,tickets:null});
 assert.deepEqual(ai.pendingOnly(unread).map(i=>i.key),['overdue','tickets'],'null counts kept, zero counts hidden');});

const rep=load('modules/payments/models/invoiceReport.ts');
test('collection report: drafts/cancelled excluded, rate, aging buckets, oldest first CSV',()=>{
 const inv=[{id:'1',number:'A',tenantName:'x',amount:350000,paidAmount:350000,balance:0,status:'paid',dueAt:'2026-10-15'},
  {id:'2',number:'B',tenantName:'y',amount:1250000,paidAmount:500000,balance:750000,status:'partial',dueAt:'2026-11-30'},
  {id:'3',number:'C',tenantName:'z',amount:180000,paidAmount:0,balance:180000,status:'draft',dueAt:'2026-12-05'},
  {id:'4',number:'D',tenantName:'w',amount:180000,paidAmount:0,balance:180000,status:'overdue',dueAt:'2026-09-20'},
  {id:'5',number:'E',tenantName:'v',amount:100000,paidAmount:0,balance:100000,status:'overdue',dueAt:'2026-11-10'},
  {id:'6',number:'F',tenantName:'u',amount:999,paidAmount:0,balance:999,status:'cancelled',dueAt:'2026-01-01'},
  {id:'7',number:'G',tenantName:'t',amount:50000,paidAmount:0,balance:50000,status:'pending',dueAt:''}];
 const r=rep.buildCollectionReport(inv,NOW);
 assert.equal(r.billed,350000+1250000+180000+100000+50000);assert.equal(r.collected,850000);assert.equal(r.outstanding,750000+180000+100000+50000);assert.equal(r.rate,44);
 const b=Object.fromEntries(r.buckets.map(x=>[x.key,x]));
 assert.equal(b.not_due.amount,750000);assert.equal(b.d1_30.amount,100000);assert.equal(b.d61_90.amount,180000,'64 days');assert.equal(b.no_due.amount,50000);assert.equal(b.d90_plus.count,0);
 const rows=rep.agingCsvRows(r,v=>v);assert.equal(rows[0][0],'D','oldest overdue first');assert.equal(rows.length,4);
 assert.equal(rep.buildCollectionReport([],NOW).rate,null);
 assert.equal(rep.agingBucket('2026-11-23',NOW).bucket,'not_due');assert.equal(rep.agingBucket('2026-08-01',NOW).bucket,'d90_plus');});

const tu=load('modules/companies/models/tenant.update.ts');
test('tenant identity: changed fields only, normalized phone (Arabic digits), validation',()=>{
 const o={name:'شبكة النور',phone:'07701234560',timezone:'Asia/Baghdad'};
 assert(!tu.buildTenantPatch({...o},o).ok);
 assert.deepEqual(tu.buildTenantPatch({...o,name:'  شبكة   النور  الجديدة '},o).patch,{name:'شبكة النور الجديدة'});
 assert.deepEqual(tu.buildTenantPatch({...o,phone:'٠٧٧٠١٢٣٤٥٦٩'},o).patch,{phone:'07701234569'});
 assert.deepEqual(tu.buildTenantPatch({...o,timezone:'UTC'},o).patch,{timezone:'UTC'});
 assert.equal(tu.buildTenantPatch({...o,phone:'123'},o).field,'phone');assert.equal(tu.buildTenantPatch({...o,name:'ab'},o).field,'name');
 assert.deepEqual(tu.normalizeTenantIdentity({data:{name:'x',phone:'07',timezone:''}}),{name:'x',phone:'07',timezone:'Asia/Baghdad'});assert.equal(tu.normalizeTenantIdentity(null),null);});

const tk=load('modules/support/models/ticket.normalize.ts');
test('ticket assignee id from assigned_to_platform_user_id',()=>{
 const [a,b]=tk.normalizeTickets([{id:'1',subject:'x',status:'open',assigned_to_platform_user_id:'u9',assigned_to_name:'سارة'},{id:'2',subject:'y',status:'open'}]);
 assert.equal(a.assigneeId,'u9');assert.equal(a.assignee,'سارة');assert.equal(b.assigneeId,'');assert.equal(b.assignee,'');});

test('ConfirmDialog renders an RTL alertdialog with both actions',()=>{
 const React=appRequire('react'),render=appRequire('react-dom/server').renderToStaticMarkup;const {ConfirmDialog}=load('shared/ui/ConfirmDialog.tsx');
 const html=render(React.createElement(ConfirmDialog,{title:'تعطيل؟',message:'نص',confirmLabel:'تعطيل الحساب',danger:true,onConfirm:()=>{},onCancel:()=>{}}));
 assert(html.includes('role="alertdialog"'));assert(html.includes('dir="rtl"'));assert(html.includes('تعطيل الحساب'));assert(html.includes('إلغاء'));assert(html.includes('kooma-danger-button'));});

test('no window.confirm left except the synchronous navigation guard',()=>{
 const hits=[];const walk=d=>{for(const e of fs.readdirSync(d,{withFileTypes:true})){const f=path.join(d,e.name);if(e.isDirectory())walk(f);else if(/\.tsx?$/.test(f)&&/window\.confirm\(/.test(fs.readFileSync(f,'utf8')))hits.push(path.relative(src,f).split(path.sep).join('/'));}};walk(src);
 assert.deepEqual(hits,['shared/hooks/unsavedChanges.ts']);});
console.log('TOTAL '+n+' PASSED');
