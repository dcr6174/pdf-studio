import {build} from 'vite';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve, dirname,relative} from 'node:path';
import ts from 'typescript';
import postcss from 'postcss';
const out=process.argv[2]||'.platform-review';
mkdirSync(out,{recursive:true});
const files=execFileSync('git',['ls-files','-co','--exclude-standard','app','lib','components','hooks','build'],{encoding:'utf8'}).trim().split('\n').filter(f=>!f.includes('vendor/'));
const read=f=>readFileSync(f,'utf8'),write=(name,v)=>writeFileSync(out+'/'+name+'.json',JSON.stringify(v,null,1)+'\n');
const pages=files.filter(f=>/\/page\.tsx$/.test(f)).sort((a,b)=>+a.includes('[')- +b.includes('['));
const generators=pages.filter(p=>read(p).includes('generateStaticParams'));
const input=Object.fromEntries(['lib/home-catalog.ts','lib/canonical-routes.ts',...generators].map((v,i)=>['p'+i,v]));
await build({configFile:false,logLevel:'error',resolve:{alias:{'@':resolve('.'),'next/image':resolve('node_modules/vinext/dist/shims/image.js')}},build:{ssr:true,outDir:'.platform-check',emptyOutDir:true,rollupOptions:{input,output:{entryFileNames:'[name].mjs'}}}});
const modules=await Promise.all(Object.keys(input).map(k=>import('../.platform-check/'+k+'.mjs')));
const [catalog,canonical]=modules;
const tools=catalog.homeTools;
const routes=new Map(),add=(route,source)=>{const path=route.split(/[?#]/)[0]||'/';if(path.startsWith('/'))routes.set(path,[...new Set([...(routes.get(path)||[]),source])]);};
const pattern=f=>f.replace(/^app/,'').replace(/\/page\.tsx$/,'')||'/';
for(const p of pages.filter(p=>!p.includes('['))) add(pattern(p),'static');
for(const [i,file] of generators.entries())for(const item of await modules[i+2].generateStaticParams())add(pattern(file).replace(/\[(\w+)\]/g,(_,k)=>item[k]),'generator');
for(const t of tools)add(t.href,'catalog');
for(const name of Object.keys(canonical.canonicalToolRoutes)){
 for(const section of ['tools','guides'])add('/'+section+'/'+name,'redirect');
}
for(const m of read('lib/legacy-metadata-paths.ts').matchAll(/^ '([^']+)',?$/gm))add(m[1],'legacy');
for(const m of read('lib/permanently-removed.ts').matchAll(/^ '([^']+)',?$/gm)){
 add(m[1],'retired');
 if(m[1].startsWith('/lab/arcade/'))add(m[1].slice(0,m[1].lastIndexOf(':')),'retired');
}
add('/tools/jpg-to-pdf/','slash normalization');
for(const m of read('dist/client/sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g))add(new URL(m[1]).pathname,'sitemap');
const distinct=a=>[...new Set(a)].sort();
const parts={},css={};
for(const f of files){
 const src=read(f), matches=r=>distinct(Array.from(src.matchAll(r),m=>m[1]??m[0]));
 if(f.endsWith('.css')){
  const breakpoints=[],values=new Set(),vars=new Set();let count=0;
  const root=postcss.parse(src);root.walkAtRules('media',r=>breakpoints.push(r.params));root.walkDecls(d=>{if(d.prop.startsWith('--'))vars.add(d.prop);if(/padding|margin|gap|font|line-height|radius/.test(d.prop))values.add(d.prop+' '+d.value);count++});
  css[f]={bytes:Buffer.byteLength(src),declarations:count,breakpoints:distinct(breakpoints),colors:matches(/#[0-9a-f]{3,8}\b/gi),tokens:distinct(vars),dimensions:distinct(values)};continue;
 }
 if(!/\.[tj]sx?$/.test(f))continue;
 const ast=ts.createSourceFile(f,src,ts.ScriptTarget.Latest,true),actions=[],labels=[],nodes=[],imports=[],states=[],conditions=[],icons=[];
 function walk(n){
 if(ts.isImportDeclaration(n)||ts.isExportDeclaration(n)||ts.isCallExpression(n)&&n.expression.kind===ts.SyntaxKind.ImportKeyword){
  const target=(n.moduleSpecifier??n.arguments?.[0])?.text;
  if(target==='lucide-react')icons.push(...(n.importClause?.namedBindings?.elements??[]).map(e=>e.name.text));
  if(target?.startsWith('.')||target?.startsWith('@/')){const name=relative('.',resolve(target.startsWith('@/')?'.':dirname(f),target.replace(/^@\//,'')));const path=['','.tsx','.ts','/index.ts','/index.tsx'].map(s=>name+s).find(v=>files.includes(v));if(path)imports.push(path);}
 }
 if(ts.isJsxOpeningElement(n)||ts.isJsxSelfClosingElement(n)){
  nodes.push(n.tagName.getText());for(const a of n.attributes.properties){
  const key=a.name?.getText();if(!key)continue;
  if(/^on[A-Z]/.test(key))actions.push(key+'@'+(ast.getLineAndCharacterOfPosition(a.getStart()).line+1));
  if(['aria-label','role','title','accept','type'].includes(key))labels.push(key+' '+(a.initializer?.getText()??'').slice(0,95));
 }}
 if(ts.isVariableDeclaration(n)&&/(?:useState|useReducer)\b/.test(n.initializer?.expression?.getText()??''))states.push(n.name.getText().split(',')[0].replace('[',''));
 if(ts.isConditionalExpression(n)||ts.isBinaryExpression(n)&&n.operatorToken.kind===ts.SyntaxKind.AmpersandAmpersandToken)conditions.push((n.condition??n.left).getText().slice(0,72));
 ts.forEachChild(n,walk);
 }
 walk(ast);
 parts[f]={imports:distinct(imports),elements:distinct(nodes),actions,labels:distinct(labels),states:distinct(states),conditions:distinct(conditions),icons:distinct(icons),colors:matches(/#[0-9a-f]{3,8}\b/gi),platform:matches(/\b(isNativeApp|Capacitor|Android|isMobile|mobileWorkspace|isTouch|matchMedia|visualViewport|isStandalone|process\.env\.\w+)\b/g)};
}
write('components',parts);write('styles',css);
const routeOf=path=>pages.find(p=>new RegExp('^'+pattern(p).replace(/\[\w+\]/g,'[^/]+')+'$').test(path));
const rows=[...routes].map(([path,sources])=>{const t=tools.find(t=>t.href===path);const retired=sources.includes('retired');const rule=retired?'lib/permanently-removed.ts':canonical.canonicalPublicPath(path)!==path?'lib/canonical-routes.ts':null;return {path,sources,template:rule??routeOf(path),title:t?.name??t?.title,purpose:t?.description??t?.note,category:t?.collection,id:t?.pdfId};});
write('routes',rows);write('catalog',tools);
const summary={templates:pages.length,dynamic:generators.length,routes:rows.length,canonical:rows.filter(r=>r.sources.includes('sitemap')).length,tools:tools.length,components:files.filter(f=>f.endsWith('.tsx')).length,css:Object.keys(css).length,api:files.filter(f=>f.endsWith('route.ts')),fallbacks:files.filter(f=>/(?:error|loading|not-found|layout)\.tsx$/.test(f)),unmatched:rows.filter(r=>!r.template).map(r=>r.path),outsideSitemap:rows.filter(r=>!r.sources.includes('sitemap')&&!r.sources.includes('retired')&&!r.sources.includes('legacy')).map(r=>r.path)};
write('summary',summary);console.log(JSON.stringify(summary).slice(0,1200));
