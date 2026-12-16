import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {unstable_dev} from 'wrangler';
import {utilityGroups} from '../lib/utility-groups.ts';
import {utilityExamples} from '../lib/utility-examples.ts';
import {utilityRedirect} from '../lib/utility-redirect.ts';

const origin='https://pdf-studio.in';
const sitemap=await readFile('dist/client/sitemap.xml','utf8');
const paths=new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>new URL(m[1]).pathname));
const kept=Object.keys(utilityGroups);
const modes=Object.values(utilityGroups).flat();
const examples=Object.values(utilityExamples).flat();
const moved=[...modes,...examples];
assert.equal(kept.length,150);
assert.equal(modes.length,840);
assert.equal(examples.length,644);
assert.equal(new Set([...kept,...moved]).size,1634);
// SHA-256 of sorted relative paths, one LF per entry, from 16 Dec's production XML.
// A renamed, dropped or invented source fails even if the total still matches.
assert.equal(createHash('sha256').update([...kept,...moved].sort().join('\n')+'\n').digest('hex'),
  'f11caac09ccdf0ef70ca7cf49391f53f78ab2943a779c853bb50e26bd93fd828');
assert.deepEqual([...paths].filter(p=>p.startsWith('/utilities/')).sort(),kept.map(s=>'/utilities/'+s).sort());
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
console.log('PASS 1,634 original addresses, 150 retained, 1,484 HTTP 301s, all '+destinations.size+' targets HTTP 200 with matching tasks or examples.');
