import assert from 'node:assert/strict';
import {moves,owners,inventory} from './migration-audit.mjs';
import {readFile} from 'node:fs/promises';
import {unstable_dev} from 'wrangler';
import {utilityGroups} from '../lib/utility-groups.ts';
import {utilityExamples} from '../lib/utility-examples.ts';
import {utilityRedirect} from '../lib/utility-redirect.ts';

const origin='https://pdf-studio.in';
const sitemap=await readFile('dist/client/sitemap.xml','utf8');
const paths=inventory(sitemap);
const kept=Object.keys(utilityGroups);
const modes=Object.values(utilityGroups).flat();
const examples=Object.values(utilityExamples).flat();
const moved=[...modes,...examples];
// The frozen manifest checks the original fingerprint. Later additions may
// coexist but must not remove or silently retarget a December source.
assert.equal(new Set([...kept,...moved]).size,kept.length+moved.length);
for(const path of owners)assert(kept.includes(path.slice(11)),path);
const sources=new Set(moved.map(slug=>'/utilities/'+slug));
for(const [source,href] of moves){
  assert(sources.has(source),source);
  assert.equal(utilityRedirect(new Request(origin+source))?.headers.get('location'),origin+href,source);
}
for(const slug of kept)assert(paths.has('/utilities/'+slug),slug);
for(const path of paths)assert.equal(utilityRedirect(new Request(origin+path)),undefined,path);
for(const slug of ['','made-up','guides/unknown','kb-to-unknown','json-to-go/extra']){
  assert.equal(utilityRedirect(new Request(origin+'/utilities/'+slug)),undefined);
}
assert.equal(utilityRedirect(new Request(origin+'/utilities/json-to-go',{method:'POST'})),undefined);
const destinations=new Map();
const expected=new Map();
for(const slug of moved){
  const path='/utilities/'+slug;
  const response=utilityRedirect(new Request('https://www.pdf-studio.in'+path+'/?ref=a%20b',{method:'HEAD'}));
  assert.equal(response?.status,301,path);
  const target=new URL(response.headers.get('location'));
  assert.equal(target.origin,origin);
  assert.equal(target.search,'?ref=a%20b');
  assert(paths.has(target.pathname),path+' -> '+target.pathname);
  assert(!paths.has(path));
  const isGuide=slug.includes('/');
  assert.equal(target.hash,(isGuide?'#example-':'#mode-')+slug.split('/').pop());
  if(!destinations.has(target.pathname))destinations.set(target.pathname,
    await readFile('dist/client/_pages'+target.pathname+'.bin','utf8'));
  const html=destinations.get(target.pathname);
  const selector=isGuide?'id="'+target.hash.slice(1)+'"':'value="'+slug+'"';
  assert(html.includes(selector),'missing '+selector+' in '+target.pathname);
  expected.set(path,target.pathname+target.hash);
}
const worker=await unstable_dev('dist/server/index.js',{
  config:'dist/server/wrangler.json',local:true,persist:false,port:0,logLevel:'error',
  experimental:{disableExperimentalWarning:true,watch:false,testMode:true,forceLocal:true}
});
try{
  const word=await worker.fetch('/utilities/word-file-check');
  const html=await word.text();
  assert(html.includes('href="/tools/pdf-inspector"'));
  assert(!html.includes('href="/utilities/pdf-inspector"'));
  for(const method of ['GET','HEAD']){
    const alias=await worker.fetch('/utilities/pdf-inspector/?ref=a%20b',{method,redirect:'manual'});
    assert.equal(alias.status,301);
    const destination=new URL(alias.headers.get('location'));
    assert.equal(destination.pathname+destination.search+destination.hash,'/tools/pdf-inspector?ref=a%20b');
  }
  const urls=[...expected.keys()];
  for(let i=0;i<urls.length;i+=8){
    await Promise.all(urls.slice(i,i+8).map(async path=>{
      const r=await worker.fetch(path,{redirect:'manual'});
      assert.equal(r.status,301,path);
      const url=new URL(r.headers.get('location'));
      assert.equal(url.pathname+url.hash,expected.get(path),path);
    }));
  }
  for(const target of destinations.keys()){
    const response=await worker.fetch(target,{redirect:'manual'});
    assert.equal(response.status,200,target);
    assert((await response.text()).includes('href="'+origin+target+'"'),target);
  }
}finally{await worker.stop();}
console.log('PASS: '+moves.size+' original redirects preserved, '+kept.length+' registered owners, '+moved.length+' HTTP 301s and '+destinations.size+' HTTP 200 destinations.');
