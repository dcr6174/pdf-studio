import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

function compile(file,shared=''){
  const src=readFileSync(file,'utf8').replace("'./public-page-cache'",JSON.stringify(shared));
  const js=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
  return 'data:text/javascript;base64,'+Buffer.from(js).toString('base64');
}
const {publicSnapshot}=await import(compile('lib/public-snapshot.ts',compile('lib/public-page-cache.ts')));
const origin='https://pdf-studio.in';
const path='/utilities/km-to-miles';
const request=(suffix=path,headers={},method='GET')=>new Request(new URL(suffix,origin),{headers,method});
const asset=()=>new Response('<h1>Converted</h1>',{headers:{'content-type':'application/octet-stream','x-robots-tag':'noindex','content-security-policy':"default-src 'none'"}});
let reads=0;
const binding={fetch:async url=>{
  reads++;
  assert.equal(url,origin+'/_pages'+path+'.bin');
  return asset();
}};
for(const accept of ['text/html','*/*']){
  const result=await publicSnapshot(request(path,{accept}),binding);
  assert.equal(result.status,200);
  assert.match(result.headers.get('content-type'),/^text\/html/);
  assert.match(result.headers.get('vary'),/RSC/);
  assert.equal(result.headers.has('x-robots-tag'),false);
  assert.equal(result.headers.has('content-security-policy'),false);
  assert.equal(await result.text(),'<h1>Converted</h1>');
}
for(const url of ['/','/analytics','/api/analytics/access',path+'?preset=1',path+'.rsc','https://www.pdf-studio.in'+path,'https://preview.workers.dev'+path,'/_pages'+path+'.bin']){
  assert.equal(await publicSnapshot(request(url),binding),undefined);
}
for(const key of ['Cookie','Authorization','Range','RSC','Next-Url','Next-Action','Next-Router-State-Tree','X-Vinext-Rsc-Render-Mode']){
  assert.equal(await publicSnapshot(request(path,{[key]:'test'}),binding),undefined);
}
for(const method of ['HEAD','POST'])assert.equal(await publicSnapshot(request(path,{},method),binding),undefined);
assert.equal(reads,2);
assert.equal(await publicSnapshot(request()),undefined);
for(const response of [new Response('Missing',{status:404}),new Response('Error',{status:503}),new Response('Unexpected HTML'),new Response('Cookie',{headers:{'set-cookie':'a=1','content-type':'application/octet-stream'}})]){
  assert.equal(await publicSnapshot(request(),{fetch:async()=>response}),undefined);
}
assert.equal(await publicSnapshot(request(),{fetch:async()=>{throw Error('Unavailable');}}),undefined);
console.log('PASS: anonymous HTML only, asset isolation, redirects, cache bypass and live fallback.');
