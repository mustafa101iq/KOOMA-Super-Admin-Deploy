const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),ts=require('typescript');
const root=path.resolve(__dirname,'../src');
let checked=0;
function visit(dir){for(const file of fs.readdirSync(dir,{withFileTypes:true})){const full=path.join(dir,file.name);if(file.isDirectory())visit(full);else if(full.endsWith('.tsx')&&full.includes(path.sep+'modules'+path.sep)&&full.includes(path.sep+'ui'+path.sep)){
 const sf=ts.createSourceFile(full,fs.readFileSync(full,'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 for(const n of sf.statements)if(ts.isImportDeclaration(n)){const target=n.moduleSpecifier.text;assert(!/\/services\//.test(target),'UI imports HTTP service: '+full);const bindings=n.importClause?.namedBindings;if(bindings&&ts.isNamedImports(bindings))for(const binding of bindings.elements)assert(!['platformService','settingsApi','operationsApi','contentApi','requestPlatform'].includes((binding.propertyName||binding.name).text)||binding.isTypeOnly||n.importClause.isTypeOnly,'UI imports backend orchestration: '+full);}
 checked++;
}}}
visit(path.join(root,'modules'));assert(checked>20);console.log('PASS '+checked+' UI files respect HTTP boundaries');
const main=fs.readFileSync(path.join(root,'main.tsx'),'utf8');const styles=[...main.matchAll(/import '([^']+\.css)'/g)].map(m=>m[1]);
assert.deepEqual(styles,['styles','presentation','mobile-v52','polish-v6','studio-v7','atelier-v8','final-v8.1','mobile-refinement-v8.2','live-api','dashboard-home','network-monitor','integration-fixes','login-screen','pages-pro','rtl-format'].map(n=>'./shared/theme/'+n+'.css'));
console.log('PASS global stylesheet cascade retained');
const app=fs.readFileSync(path.join(root,'app/App.tsx'),'utf8');assert(!/useQuery\(|requestPlatform\(|fetch\(/.test(app));assert(app.includes('key={session.scope}'));assert(!fs.existsSync(path.join(root,'modules/platform')));console.log('PASS composition root remounts private feature state per session');
