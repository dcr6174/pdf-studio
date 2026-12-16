import {sitemapPath} from './sitemap-path.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

function moduleUrl(path, imports={}) {
 let source=readFileSync(path,'utf8');
 for(const [name,url] of Object.entries(imports))source=source.replace("'"+name+"'",JSON.stringify(url));
 const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
 return 'data:text/javascript;base64,'+Buffer.from(js).toString('base64');
}
const policy=moduleUrl('lib/public-page-cache.ts');
const {cacheablePublicRequest:allowed,publicPageCache}=await import(policy);
const {edgeCachedHtml}=await import(moduleUrl('lib/public-edge-cache.ts',{'./public-page-cache':policy}));
const request=(path,headers={},method='GET')=>new Request(new URL(path,'https://pdf-studio.in'),{headers,method});
const urls=Array.from(readFileSync(sitemapPath(),'utf8').matchAll(/<loc>(.*?)<\/loc>/g),m=>m[1]);
assert(urls.length);
for(const url of urls)for(const accept of ['text/html','*/*'])assert(allowed(request(url,{accept})),url);
for(const path of ['/','/media','/archives/zip','/business/rent-receipt/guides/example','/planning/guides/example','/utilities/json-formatter','/guides/merge-pdf','/sitemap'])assert(allowed(request(path)),path);
for(const path of ['/analytics','/api/analytics/access','/api/owner/login','/tools/a?b=1','/tools/a.rsc','/sitemap.xml','/utilities-private','/media/test.js','/business/%2F','/private'])assert(!allowed(request(path)),path);
for(const method of ['POST','HEAD','OPTIONS'])assert(!allowed(request('/tools',{},method)));
for(const accept of ['application/json','text/html;q=0, */*','*/*;q=0.00','application/json, */*','text/x-component, text/html'])assert(!allowed(request('/tools',{accept})),accept);
for(const accept of ['*/*;q=0.8','text/html,application/xhtml+xml,*/*;q=0.8','TEXT/HTML'])assert(allowed(request('/tools',{accept})),accept);
const tasks=[],ctx={waitUntil(p){tasks.push(p)}},entries=new Map();
const store={async match(key){return entries.get(key.url)?.clone()},async put(key,value){entries.set(key.url,value)}};
const load=async(req,response)=>{
 const result=await edgeCachedHtml(req,ctx,async()=>publicPageCache(req,response));
 await Promise.all(tasks.splice(0));
 return result;
};
const html=(text,headers={},status=200)=>new Response(text,{headers:{'Content-Type':'text/html; charset=utf-8',...headers},status});
const previous=globalThis.caches;
try{
 globalThis.caches={default:store};
 const page='/utilities/json-formatter',req=request(page);
 for(const response of [html('cookie',{'Set-Cookie':'test=y'}),html('private',{'Cache-Control':'private'}),html('never',{'Cache-Control':'no-store'}),html('gone',{},404),html('busy',{},503),Response.json({x:1})]){
  assert.equal(await load(req,response),response);
  assert.equal(entries.size,0);
 }
 await load(request(page,{accept:'*/*'}),html('public'));
 assert.equal(entries.size,1);
 const hit=await load(request(page,{accept:'text/html'}),html('miss'));
 assert.equal(hit.headers.get('X-Edge-Cache'),'HIT');
 assert.equal(await hit.text(),'public');
 for(const h of ['Cookie','Authorization','RSC','Range','Next-Router-State-Tree','Next-Router-Prefetch','Next-Router-Segment-Prefetch','Next-Url','X-Vinext-Interception-Context','X-Vinext-Mounted-Slots','X-Vinext-Rsc-Render-Mode']){
  const response=html('other');
  assert.equal(await load(request(page,{[h]:'1'}),response),response,h);
 }
 assert.equal(await (await load(req,html('miss'))).text(),'public');
}finally{if(previous===undefined)delete globalThis.caches;else globalThis.caches=previous}
console.log('PASS public edge cache across '+urls.length+' sitemap entries, crawler reuse, private and non-HTML bypass.');
