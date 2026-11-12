const fs=require('fs'),assert=require('node:assert/strict'),ts=require('../node_modules/typescript');
const compile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
function load(file,req){const m={exports:{}};new Function('exports','require','module',compile(fs.readFileSync(__dirname+'/../src/'+file,'utf8').replace("import {platformApiBaseUrl as baseUrl} from '../config/env';","const baseUrl='/api/v1/platform';").replace('import.meta.env.VITE_PLATFORM_API_BASE_URL','undefined')))(m.exports,req,m);return m.exports;}
const perms=load('core/auth/permissions.ts',require);

// Render the actual controls for read-only and authorized users.
const path=require('path'),React=require('react'),render=require('react-dom/server').renderToStaticMarkup;
function ui(file){return load(file,n=>{
 if(n.endsWith('.css'))return {};
 if(n.includes('CompanyNetworkPanel'))return {CompanyNetworkPanel:()=>null};
 if(n.startsWith('.'))return ui(path.posix.normalize(path.posix.join(path.posix.dirname(file),n))+'.ts'+(fs.existsSync(path.join(__dirname,'../src',path.posix.normalize(path.posix.join(path.posix.dirname(file),n))+'.tsx'))?'x':''));
 return require(n);
});}
const Menu=ui('modules/companies/ui/CompanyAdminAccess.tsx').CompanyActionMenu;
const Plans=ui('modules/plans/ui/PlansPage.tsx').Plans;
for(const allowed of [false,true]){
 const html=render(React.createElement(Menu,{user:{active:true,permissions:allowed?['manageTenants']:[]},company:{id:'1',name:'fixture',status:'active'},onSelect(){}}));
 assert.equal(html.includes('kooma-company-more'),allowed);
 const plans=render(React.createElement(require('@tanstack/react-query').QueryClientProvider,{client:new (require('@tanstack/react-query').QueryClient)()},React.createElement(Plans,{canManage:allowed,companies:[],serverPlans:[],accessToken:'fixture',onInfo(){},onRefresh(){}})));
 assert.equal(plans.includes('class="kooma-add-plan"'),allowed);
}
console.log('PASS company menu and plan creation authorization rendering');

const Companies=ui('modules/companies/ui/CompaniesPage.tsx').Companies;
const Details=ui('modules/companies/ui/CompanyDetails.tsx').CompanyDetails;
const company={id:'fixture',name:'fixture',slug:'fixture',phone:'07700000000',owner:'fixture',ownerPhone:'07700000000',ownerUsername:'fixture',governorate:'fixture',package:'start',status:'active',tenantStatus:'active',subscriptionStatus:'active',subscribers:1,limit:250,towers:1,towerLimit:2,expiry:'2026-12-01'};
for(const allowed of [false,true]){
 const user={active:true,permissions:allowed?['manageTenants','manageSubscriptions']:[]};
 const list=render(React.createElement(Companies,{user,companies:[company],globalQuery:'',onQueryChange(){},onNew(){},openCompany(){},onAction(){}}));
 assert.equal(list.includes('إضافة شركة جديدة'),allowed);
 const details=render(React.createElement(Details,{user,company,token:'fixture',onBack(){},onRenew(){},onAction(){}}));
 assert.equal(details.includes('فتح نموذج التجديد'),allowed);
 const plan={id:'start',name:'fixture',monthly_price:1,subscriber_limit:250,tower_limit:2,description:null,active:true,tenants_count:0,sort_order:1};
 const plans=render(React.createElement(require('@tanstack/react-query').QueryClientProvider,{client:new (require('@tanstack/react-query').QueryClient)()},React.createElement(Plans,{canManage:allowed,companies:[],serverPlans:[plan],accessToken:'fixture',onInfo(){},onRefresh(){}})));
 assert.equal(plans.includes('kooma-plan-edit'),allowed);
 assert.equal(plans.includes('kooma-plan-icon-action'),allowed);
}
console.log('PASS company creation, renewal and plan edit/disable controls respect permissions');
