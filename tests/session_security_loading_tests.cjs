const fs=require('fs'),assert=require('node:assert/strict'),ts=require('../node_modules/typescript');
const compile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
function load(file,req){const m={exports:{}};new Function('exports','require','module',compile(fs.readFileSync(__dirname+'/../src/'+file,'utf8').replace('import.meta.env.VITE_PLATFORM_API_BASE_URL','undefined')))(m.exports,req,m);return m.exports;}
const perms=load('core/auth/permissions.ts',require);
const app=fs.readFileSync(__dirname+'/../src/app/App.tsx','utf8');
let effects=[],states=[],cursor=0,session=null,calls=[];
const react={useState(initial){const i=cursor++;if(!(i in states))states[i]=i===0?session:initial;return [states[i],v=>states[i]=typeof v==='function'?v(states[i]):v];},useRef:v=>({current:v}),useCallback:f=>f,useEffect:f=>effects.push(f)};
const api={dashboard:async()=>{calls.push('dashboard');return {};},tenants:async()=>{calls.push('tenants');return [];},plans:async()=>{calls.push('plans');return [];}};
const App=load('app/App.tsx',n=>n==='react'?react:n==='react/jsx-runtime'?{jsx:()=>null,jsxs:()=>null}:n.includes('/permissions')?perms:n.includes('/platform.service')?{platformService:api}:n.includes('/client')?{PlatformApiError:class extends Error{}}:n.includes('/useDialogAccessibility')?{useDialogAccessibility(){}}:n.includes('/adapters')?{toCompany:x=>x}:{}).default;
async function scenario(permissions){effects=[];states=[];cursor=0;calls=[];session={access_token:'fixture',user:{active:true,role:'superAdmin',permissions}};App();effects[0]();await new Promise(setImmediate);return [...calls];}
(async()=>{
assert.deepEqual(await scenario([]),[]);
assert.deepEqual(await scenario(['viewPlatformStats']),['dashboard']);
assert.deepEqual(await scenario(['viewTenants']),['tenants','plans']);
assert.deepEqual(await scenario(['managePlans']),['plans']);
assert.deepEqual(await scenario(['manageTenants','manageSubscriptions']),[]);
console.log('PASS 5 API permission loading scenarios');
const body=app.slice(app.indexOf('    sessionEpoch.current++;'),app.indexOf('  },[]);',app.indexOf('  const clearSession')));
const names=[...new Set(body.match(/set\w+(?=\()/g))];let values={};const epoch={current:0};
const clear=new Function('sessionEpoch',...names,body).bind(null,epoch,...names.map(n=>v=>values[n]=v));
clear();assert.equal(epoch.current,1);for(const name of ['setSession','setTemporaryPassword','setCompanyAction','setRenewCompanyId','setSelectedCompany'])assert.equal(values[name],null);assert.deepEqual(values.setCompanies,[]);assert.equal(values.setAddCompanyOpen,false);
console.log('PASS shared cleanup clears sensitive state');
// Execute the actual reset handler, resolving the server response after invalidation.
const begin=app.indexOf('  async function confirmCompanyAction('),end=app.indexOf('  // Keep background',begin);
let resolve,password=null;const pending=new Promise(r=>resolve=r);const user={active:true,permissions:['manageTenants']};
const action=new Function('session','companyAction','companies','hasPermission','sessionEpoch','requestPlatform','setTemporaryPassword','setCompanyAction','setRefreshIndex','setMessage','getActionError',compile(app.slice(begin,end))+';return confirmCompanyAction;')({user,access_token:'fixture'},{id:'1',kind:'reset'},[{id:'1'}],perms.hasPermission,epoch,()=>pending,v=>password=v,()=>{},()=>{},()=>{},String);
const result=action(0,'');clear();resolve({temporary_password:'fixture-secret'});await result;assert.equal(password,null);console.log('PASS stale reset response cannot restore password');
})().catch(e=>{console.error(e);process.exitCode=1;});
// Render the actual controls for read-only and authorized users.
const path=require('path'),React=require('react'),render=require('react-dom/server').renderToStaticMarkup;
function ui(file){return load(file,n=>{
 if(n.endsWith('.css'))return {};
 if(n.includes('CompanyNetworkPanel'))return {CompanyNetworkPanel:()=>null};
 if(n.startsWith('.'))return ui(path.posix.normalize(path.posix.join(path.posix.dirname(file),n))+'.ts'+(fs.existsSync(path.join(__dirname,'../src',path.posix.normalize(path.posix.join(path.posix.dirname(file),n))+'.tsx'))?'x':''));
 return require(n);
});}
const Menu=ui('modules/platform/auth/CompanyAdminAccess.tsx').CompanyActionMenu;
const Plans=ui('modules/platform/plans/PlansPage.tsx').Plans;
for(const allowed of [false,true]){
 const html=render(React.createElement(Menu,{user:{active:true,permissions:allowed?['manageTenants']:[]},company:{id:'1',name:'fixture',status:'active'},onSelect(){}}));
 assert.equal(html.includes('kooma-company-more'),allowed);
 const plans=render(React.createElement(Plans,{canManage:allowed,companies:[],serverPlans:[],accessToken:'fixture',onInfo(){},onRefresh(){}}));
 assert.equal(plans.includes('class="kooma-add-plan"'),allowed);
}
console.log('PASS company menu and plan creation authorization rendering');

