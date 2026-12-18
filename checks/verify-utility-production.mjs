// Node 22.13+ with parse5. No credentials, redirects disabled. Run from kit root.
import {site,required,moves,inventory,extract,audit} from './migration-audit.mjs';
import {writeFile,rm} from 'node:fs/promises';
import assert from 'node:assert/strict';
const local=process.argv.includes('--local');
const getOnly=process.argv.includes('--get-only');
const sample=process.argv.includes('--sample');
if(process.argv.slice(2).some(x=>!['--local','--sample','--get-only'].includes(x)))throw Error('Usage: node checks/verify-utility-production.mjs [--local] [--sample] [--get-only]');
const file=(getOnly?'get-':'')+(local?'local-worker':'production')+(sample?'-sample':'')+'.json';
const sampleSlugs=['bits-to-kb','moving-average','line-length-report','json-to-go','photos-to-powerpoint','docx-set-paragraph-alignment','xlsx-set-screen-zoom','kelvin-to-celsius','moving-average-three-day-order-count','measure-caption-lines-before-publishing','make-an-ean-13-proof','spot-a-page-without-searchable-text-in-a-mixed-pdf','locate-a-negative-correlation-window-between-positive-sections'];
const sources=[...moves].filter(([source])=>!sample||sampleSlugs.includes(source.split('/').pop()));
assert.equal(sources.length,sample?13:1484);
let server,origin=site;
const report={getOnly,scope:sample?'sample':'full',started:new Date(),environment:local?'local Worker':'production',requests:[],issues:[],status:'incomplete'};
async function get(path,method='GET'){
 const row={path,method};report.requests.push(row);
 const start=performance.now();
 try{
  const response=await fetch(origin+path,{method,redirect:'manual',signal:AbortSignal.timeout(15000),headers:{'user-agent':'PDFStudioMigrationAudit/1.0'}});
  const body=await response.text();
  Object.assign(row,{status:response.status,location:response.headers.get('location'),cache:response.headers.get('x-edge-cache'),robots:response.headers.get('x-robots-tag')});
  if([401,403,429,503].includes(row.status)||response.headers.has('cf-mitigated')){
   row.detail=body.slice(0,90);throw Error('Access or service limitation at '+path+' HTTP '+row.status);
  }
  return {...row,body};
 }catch(e){row.error=String(e.cause||e);throw e}
 finally{row.ms=Math.round(performance.now()-start)}
}
async function pool(items,fn){
 let width=2;
 for(let i=0;i<items.length;){
  if(getOnly&&i>=12)width=i<42?4:6;
  const pair=await Promise.allSettled(items.slice(i,i+width).map(fn));
  for(const item of pair)if(item.status==='rejected')throw item.reason;
  if(i%50<width){
   console.log(report.requests.length+' requests so far');
   await writeFile(file+'.partial',JSON.stringify(report));
  }
  i+=width;
  if(!local)await new Promise(resolve=>setTimeout(resolve,getOnly?300:180));
 }
}
try{
 if(local){
  const {unstable_dev}=await import('wrangler');
  server=await unstable_dev('dist/server/index.js',{config:'dist/server/wrangler.json',port:0,local:true,persist:false,logLevel:'error',experimental:{watch:false,forceLocal:true,testMode:true,disableExperimentalWarning:true}});
  origin='http://'+server.address+':'+server.port;
 }
 report.origin=origin;
 const xml=await get('/sitemap.xml');
 assert.equal(xml.status,200,'Sitemap HTTP');
 const paths=inventory(xml.body);
 report.sitemap=paths.size;
 const docs=new Map();
 const targets=new Set([...required,'/utilities',...Array.from(paths).filter(p=>/^\/(hi|te|zh-cn|zh-tw|zh-hans|zh-hant)\//.test(p))]);
 async function page(path){
  const r=await get(path);
  if(r.status!==200||/\b(noindex|none)\b/i.test(r.robots||'')){report.issues.push({path,error:'Page status or robots',status:r.status});return}
  docs.set(path,extract(r.body));
 }
 if(sample){
  targets.clear();
  for(const [,href] of sources)targets.add(href.split('#')[0]);
  for(const path of ['/utilities/word-file-check','/tools/merge-pdf','/hi/tools/merge-pdf','/te/tools/merge-pdf'])targets.add(path);
 }
 await pool([...targets],page);
 const alternates=new Set();
 for(const d of docs.values())for(const [,href] of d.alternates){
  const p=href.slice(site.length);
  if(href.startsWith(site+'/')&&paths.has(p)&&p!=='/'&&!targets.has(p))alternates.add(p);
 }
 await pool([...alternates],page);
 const result=audit(paths,docs,false,sources,targets);
 report.stats=result.stats;report.issues.push(...result.issues);
 const invalid=await get('/utilities/migration-audit-unknown-20261216');
 if(invalid.status!==404||!invalid.robots?.includes('noindex'))report.issues.push({error:'Unknown URL should be noindex 404'});
 const probe=await get('/utilities/pdf-inspector');
 report.inspector={status:probe.status,canonical:extract(probe.body).canon,location:probe.location};
 if(probe.status!==301||probe.location!==origin+'/tools/pdf-inspector')report.issues.push({error:'Inspector alias must redirect directly',actual:probe.location});
 const query='?ref=a%20b&tag=1&tag=2&v=%2F';
 await pool(sources,async ([source,target])=>{
  const [page,hash]=target.split('#');
  for(const [method,suffix,search] of getOnly?[['GET','','']]:[['GET','',''],['HEAD','/'+query,query],['GET',query,query]]){
   const r=await get(source+suffix,method),expected=origin+page+search+'#'+hash;
   if(r.status!==301||r.location!==expected)report.issues.push({source,method,expected,status:r.status,actual:r.location});
  }
 });
 report.status=report.issues.length?'failed':'passed';
}catch(e){report.status=e.code==='ERR_ASSERTION'?'failed':'incomplete';report.error=String(e.cause||e)}
finally{
 if(server)await server.stop();
 report.finished=new Date();
 report.count=report.requests.length;
 await writeFile(file,JSON.stringify(report,null,1));
 await rm(file+'.partial',{force:true});
 console.log({...report,requests:report.count,issues:report.issues.slice(0,5)});
 process.exitCode=report.status==='passed'?0:report.status==='failed'?1:2;
}
