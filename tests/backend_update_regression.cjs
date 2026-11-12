const fs=require('fs'),assert=require('assert'),ts=require('../node_modules/typescript');
const permissions={exports:{}};new Function('exports',ts.transpileModule(fs.readFileSync(__dirname+'/../src/core/auth/permissions.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(permissions.exports);permissions.hasPermission=permissions.exports.hasPermission;
const root=__dirname+'/../src/';let client=fs.readFileSync(root+'core/api/apiClient.ts','utf8').replace("import {platformApiBaseUrl as baseUrl} from '../config/env';","const baseUrl='/api/v1/platform';").replace('import.meta.env.VITE_PLATFORM_API_BASE_URL','undefined');
const compiled=ts.transpileModule(client,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const mod={exports:{}};new Function('exports','require','module',compiled)(mod.exports,require,mod);
const {validationFields,PlatformApiError,CreationOutcomeUnknownError,requestPlatform}=mod.exports;
let count=0;const pass=(name)=>{count++;console.log('PASS '+name);};
(async()=>{
assert.deepStrictEqual(validationFields({owner:{phone:['bad']},slug:['used']}),{'owner.phone':['bad'],slug:['used']});pass('nested field details');
assert.deepStrictEqual(validationFields({'owner._username':['bad']}),{'owner.username':['bad']});pass('model-state field normalization');
assert.deepStrictEqual(validationFields(null),{});pass('absent validation details');
global.fetch=async()=>new Response(JSON.stringify({success:false,error:{code:'validation_error',message:'bad',details:{owner:{phone:['bad']}}}}),{status:422});
await assert.rejects(()=>requestPlatform('/test'),e=>e instanceof PlatformApiError&&e.details.owner.phone[0]==='bad');pass('API client preserves validation details');
const app=fs.readFileSync(root+'modules/companies/controllers/useCompanyController.ts','utf8');const part=app.slice(app.indexOf('  async function createCompany('),app.indexOf('  async function renewCompany('));const js=ts.transpileModule(part,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
function setup(behavior,grants=['manageTenants']){let calls=0;const storage=new Map();const store={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};const fn=new Function('session','apiPlans','sessionStorage','companyService','CreationOutcomeUnknownError','PlatformApiError','setRefreshIndex','visit','hasPermission',js+';return createCompany;')({user:{id:'test',active:true,permissions:grants},access_token:'fixture'},[{id:'start',active:true}],store,{createTenant:async()=>{calls++;return behavior();}},CreationOutcomeUnknownError,PlatformApiError,()=>{},()=>{},permissions.hasPermission);return {fn,calls:()=>calls};}
const form={name:'ab',slug:'test',phone:'1234567890',owner:'cd',ownerUsername:'fresh',ownerPhone:'1234567890',ownerPassword:'fixture-only',package:'start',trialDays:3};
let denied=setup(()=>({id:'saved',owner:{id:'owner'}}),[]);await assert.rejects(()=>denied.fn(form));assert.equal(denied.calls(),0);pass('missing create permission blocks POST');
let x=setup(()=>({id:'saved'}));await assert.rejects(()=>x.fn(form),CreationOutcomeUnknownError);await assert.rejects(()=>x.fn(form),CreationOutcomeUnknownError);assert.equal(x.calls(),1);pass('incomplete success blocks second POST');
x=setup(()=>{throw new TypeError('network');});await assert.rejects(()=>x.fn(form),CreationOutcomeUnknownError);await assert.rejects(()=>x.fn(form),CreationOutcomeUnknownError);assert.equal(x.calls(),1);pass('uncertain network outcome blocks retry');
x=setup(()=>{throw new PlatformApiError(422,'validation_error','bad',{slug:['used']});});await assert.rejects(()=>x.fn(form),PlatformApiError);await assert.rejects(()=>x.fn(form),PlatformApiError);assert.equal(x.calls(),2);pass('explicit validation rejection allows corrected retry');
x=setup(()=>({id:'saved',owner:{id:'owner'}}));assert.equal((await x.fn(form)).id,'saved');await assert.rejects(()=>x.fn(form),CreationOutcomeUnknownError);assert.equal(x.calls(),1);pass('complete success and duplicate guard');
console.log('TOTAL '+count+' PASSED');
})().catch(e=>{console.error(e);process.exitCode=1;});
