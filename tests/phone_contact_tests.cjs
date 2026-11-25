// Phone formatting (central service) + support ticket contact details.
const fs=require('fs'),assert=require('assert/strict'),ts=require('../node_modules/typescript'),{createRequire}=require('module'),path=require('path');
const appRequire=createRequire(path.resolve(__dirname,'../package.json'));const src=path.join(__dirname,'../src');
const cache=new Map();
function load(rel,imports={}){rel=rel.split(path.sep).join('/');const key=rel+JSON.stringify(Object.keys(imports));if(cache.has(key))return cache.get(key);
 const js=ts.transpileModule(fs.readFileSync(path.join(src,rel),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;const m={exports:{}};cache.set(key,m.exports);
 new Function('exports','require','module',js)(m.exports,n=>{if(imports[n])return imports[n];if(!n.startsWith('.'))return n.endsWith('.css')?{}:appRequire(n);const base=path.resolve(src,path.dirname(rel),n);const ext=['.ts','.tsx','/index.ts'].find(e=>fs.existsSync(base+e));if(!ext)throw new Error('cannot resolve '+n+' from '+rel);return load(path.relative(src,base+ext),imports);},m);
 return m.exports;}
let n=0;const test=async(name,fn)=>{await fn();n++;console.log('PASS '+name);};
(async()=>{
 const f=load('shared/format/format.ts');
 await test('normalizePhone: Arabic-Indic digits',()=>{assert.equal(f.normalizePhone('٠٧٧٠١٢٣٤٥٦٧'),'07701234567');assert.equal(f.normalizePhone('۰۷۸۰۱۲۳۴۵۶۷'),'07801234567');});
 await test('normalizePhone: +964 / 00964 / 964 → local 07…',()=>{assert.equal(f.normalizePhone('+964 770 123 4567'),'07701234567');assert.equal(f.normalizePhone('00964-770-123-4567'),'07701234567');assert.equal(f.normalizePhone('9647701234567'),'07701234567');assert.equal(f.normalizePhone('+٩٦٤٧٧٠١٢٣٤٥٦٧'),'07701234567');});
 await test('normalizePhone: spaces, dashes, brackets stripped',()=>{assert.equal(f.normalizePhone(' 0770 123-4567 '),'07701234567');assert.equal(f.normalizePhone('(0770) 123 4567'),'07701234567');});
 await test('normalizePhone: never more than 11 digits (typing / paste)',()=>{assert.equal(f.normalizePhone('077012345678999'),'07701234567');assert.equal(f.normalizePhone('0770 123 4567 89'),'07701234567');assert.equal(f.normalizePhone('').length,0);assert.equal(f.normalizePhone(null),'');});
 await test('validation: exactly 11 digits starting with 07',()=>{assert.equal(f.isValidPhone('07701234567'),true);assert.equal(f.isValidPhone('+9647701234567'),true);assert.equal(f.isValidPhone('0770123456'),false);assert.equal(f.isValidPhone('08801234567'),false);assert.equal(f.isValidPhone('1234567890'),false);assert.equal(f.phoneError('0770'),f.PHONE_ERROR);assert.equal(f.phoneError('07701234567'),null);assert.match(f.PHONE_ERROR,/11 رقماً/);});
 await test('display: 0770 123 4567; invalid kept as digits; empty → —',()=>{assert.equal(f.formatPhone('07701234567'),'0770 123 4567');assert.equal(f.formatPhone('+964 780 000 0001'),'0780 000 0001');assert.equal(f.formatPhone('12345'),'12345');assert.equal(f.formatPhone(''),'—');assert.equal(f.groupPhone('07701'),'0770 1');});
 await test('links: tel: international, WhatsApp wa.me/964…',()=>{assert.equal(f.telHref('07701234567'),'tel:+9647701234567');assert.equal(f.whatsappHref('0770 123 4567'),'https://wa.me/9647701234567');assert.equal(f.whatsappHref('12345'),null);assert.equal(f.telHref(''),null);});
 await test('login identifier: usernames untouched, phones normalized',()=>{assert.equal(f.normalizeLoginIdentifier('tabarak.admin'),'tabarak.admin');assert.equal(f.normalizeLoginIdentifier('ahmed_07'),'ahmed_07');assert.equal(f.normalizeLoginIdentifier('٠٧٧٠١٢٣٤٥٦٧'),'07701234567');assert.equal(f.normalizeLoginIdentifier('+964 770 123 4567'),'07701234567');assert.equal(f.normalizeLoginIdentifier('0770123456789'),'07701234567');});

 const React=appRequire('react'),render=appRequire('react-dom/server').renderToStaticMarkup;
 await test('PhoneInput renders grouped LTR value, tel keyboard',()=>{const {PhoneInput}=load('shared/format/PhoneInput.tsx');const html=render(React.createElement(PhoneInput,{value:'07701234567',onValueChange:()=>{}}));assert(html.includes('value="0770 123 4567"'));assert(html.includes('dir="ltr"'));assert(html.includes('type="tel"'));assert(html.includes('kf-phone-input'));});
 await test('Phone + PhoneLinks: LTR isolate, tel and WhatsApp links',()=>{const {Phone,PhoneLinks}=load('shared/format/phone.tsx');
  const plain=render(React.createElement(Phone,{value:'07701234567'}));assert.match(plain,/<bdi dir="ltr" class="kf-ltr kf-phone">0770 123 4567<\/bdi>/);
  const link=render(React.createElement(Phone,{value:'07701234567',link:true}));assert(link.includes('href="tel:+9647701234567"'));assert(link.includes('dir="ltr"'));
  const links=render(React.createElement(PhoneLinks,{value:'07701234567',label:'المالك'}));assert(links.includes('https://wa.me/9647701234567'));assert(links.includes('rel="noopener noreferrer"'));assert(links.includes('واتساب المالك'));
  assert.equal(render(React.createElement(PhoneLinks,{value:''})),'');});

 const tu=load('modules/companies/models/tenant.update.ts');
 await test('company edit: phone normalized and limited to the 07 format',()=>{const o={name:'شبكة',phone:'07701234560',timezone:'Asia/Baghdad'};assert.deepEqual(tu.buildTenantPatch({...o,phone:'+964 770 123 4569'},o).patch,{phone:'07701234569'});const bad=tu.buildTenantPatch({...o,phone:'0770123'},o);assert.equal(bad.field,'phone');assert.equal(bad.message,f.PHONE_ERROR);});

 const c=load('modules/support/models/ticket.contact.ts');
 await test('ticket contact: only real tenant fields (phone, owner)',()=>{const v=c.normalizeTicketContact({success:true,data:{id:'t1',name:'شبكة النور',phone:'07701234560',owner:{id:'o',name:'مالك 1',username:'owner1',phone:'07800000000'}}});
  assert.deepEqual(v,{tenantId:'t1',companyName:'شبكة النور',companyPhone:'07701234560',ownerName:'مالك 1',ownerUsername:'owner1',ownerPhone:'07800000000'});
  assert.deepEqual(c.normalizeTicketContact({name:'x'},'t9'),{tenantId:'t9',companyName:'x',companyPhone:'',ownerName:'',ownerUsername:'',ownerPhone:''});assert.equal(c.normalizeTicketContact(null),null);});

 const calls=[];const live=load('core/api/features.live.ts',{'./apiClient':{requestPlatform:async(...a)=>{calls.push(a);return {};}}});
 await live.tenantExtrasApi.tenant('t','a/b');
 await test('contact fetch is a read-only GET /tenants/{id}',()=>{assert.equal(calls[0][0],'/tenants/a%2Fb');assert.equal(calls[0][1].method,undefined);assert.equal(calls[0][1].body,undefined);});

 const svc=fs.readFileSync(path.join(src,'modules/support/services/support.service.ts'),'utf8');
 const ctl=fs.readFileSync(path.join(src,'modules/support/controllers/useSupportTicketsController.ts'),'utf8');
 await test('support: contact cached per tenant id, fetched on open',()=>{assert.match(svc,/tenant: tenantExtrasApi\.tenant/);assert.match(ctl,/contactCache\.current\.get\(tenantId\)/);assert.match(ctl,/void loadContact\(ticket\.tenantId\)/);});
 await test('no per-page phone regex left in forms',()=>{for(const rel of ['modules/companies/controllers/useAddCompanyModalController.ts','modules/companies/ui/AddCompanyModal.tsx','modules/staff/ui/PlatformStaffPanel.tsx','modules/companies/ui/CompanyIdentityPanel.tsx']){const s=fs.readFileSync(path.join(src,rel),'utf8');assert(!/\\d\{10,15\}|maxLength=\{15\}|maxLength=\{16\}/.test(s),rel);}});
 console.log(`TOTAL ${n} PASSED`);
})().catch(e=>{console.error(e);process.exitCode=1;});
