import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {localReconciliationGuides as guides} from '../lib/local-reconciliation-guides.ts';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const origin=process.argv[2];
assert.match(origin||'',/^https?:\/\//);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
const actions={'csv-adjacent-change-report':'Find transitions','csv-key-absence-report':'Find missing keys','json-patch-preview':'Preview JSON patch'};
const file=(name,text)=>({name,mimeType:'text/plain',buffer:Buffer.from(text)});
try{
 for(const width of [1366,360]){
  const c=await browser.newContext({viewport:{width,height:840},isMobile:width===360,hasTouch:width===360,acceptDownloads:true});
  const p=await c.newPage(),egress=[],writes=[];
  await c.route('**/*',route=>{
   const req=route.request(),url=req.url(),payload=req.postData()??'';
   const query=new URL(url).search;
   if(/b12-data-private|B12NoUploadValue/.test(url+' '+payload)||/Unknown|Red(?:%20|[ +])bin|\bready\b|label(?:\.|%2E)home/.test(query+' '+payload))egress.push(url);
   if(!['GET','HEAD','OPTIONS'].includes(req.method())&&!url.endsWith('/api/analytics'))writes.push(url);
   return url.startsWith(origin+'/')||/^(blob:|data:)/.test(url)?route.continue():route.abort();
  });
  const input=p.locator('#everyday-input'),reference=p.locator('#everyday-reference'),output=p.locator('#everyday-output');
  const waitValue=(selector,s)=>p.waitForFunction(([sel,value])=>document.querySelector(sel)?.value===value,[selector,s]);
  for(const g of guides){
   const path='/utilities/'+g.tool,guide='/utilities/guides/'+g.slug;
   assert.equal((await p.goto(origin+guide)).status(),200);
   await p.locator('main article a[href="'+path+'"]').click();
   await p.waitForURL(origin+path);
   await p.getByRole('button',{name:'Try sample'}).click();
   await p.waitForFunction(()=>document.querySelector('#everyday-output')?.value);
   const run=p.getByRole('button',{name:actions[g.tool],exact:true});
   const inputs=p.locator('main input[type=file]');
   let source=g.input;
   if(g.tool==='csv-adjacent-change-report'){
    const line=source.indexOf('\n');
    await p.getByRole('textbox',{name:'Columns to track'}).fill(source.slice(0,line));
    source=source.slice(line+1);
   }
   if(g.tool==='csv-key-absence-report'){
    const x=JSON.parse(source);
    await p.getByRole('textbox',{name:'Key headers (comma-separated)'}).fill(x.keys);
    await inputs.nth(0).setInputFiles(file('b12-data-private-reference.csv',x.reference));
    await waitValue('#everyday-reference',x.reference);
    source=x.source;
   }
   await inputs.last().setInputFiles(file('b12-data-private-source.txt',source));
   await waitValue('#everyday-input',source);
   await run.click();
   await waitValue('#everyday-output',g.expected);
   const download=p.waitForEvent('download');
   await p.getByRole('button',{name:'Download JSON',exact:true}).click();
   const saved=await download,chunks=[];
   for await(const chunk of await saved.createReadStream())chunks.push(chunk);
   assert.equal(saved.suggestedFilename(),'pdf-studio-'+g.tool+'.json');
   assert.equal(Buffer.concat(chunks).toString('utf8'),g.expected);
   assert.equal(await p.locator('main a[href="'+guide+'"]').count(),1);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   if(g.tool==='csv-key-absence-report')await reference.fill('B12NoUploadValue\n"');
   else await input.fill('B12NoUploadValue\n"');
   assert.equal(await output.inputValue(),'');
   await run.click();
   await p.getByRole('alert').waitFor();
   assert.equal(await output.inputValue(),'');
   await p.getByRole('button',{name:'Try sample'}).click();
   await p.waitForFunction(()=>document.querySelector('#everyday-output')?.value);
  }
  assert.deepEqual(egress,[]);assert.deepEqual(writes,[]);
  console.log(width+'px: all six local reconciliation guides, source/reference file pickers, exact JSON downloads, stale/invalid/sample recovery, no observed input egress or overflow.');
  await c.close();
 }
}finally{await browser.close();}
