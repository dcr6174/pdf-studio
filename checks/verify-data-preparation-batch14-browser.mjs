import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {batch14DataGuides as guides} from '../lib/batch14-data-guides.ts';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const origin=process.argv[2];assert.match(origin||'',/^https?:\/\//);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
const controls={
 'csv-column-type-profile':['Profile column types','JSON','csv','B14_PRIVATE_53\n"'],
 'csv-pad-trailing-fields':['Pad trailing fields','CSV','csv','a,b\nB14_PRIVATE_53,2,3'],
 'ndjson-field-projection':['Keep selected fields','JSONL','jsonl','{"B14_PRIVATE_53":1,"B14_PRIVATE_53":2}']
};
try{
 for(const width of [1366,360]){
  const c=await browser.newContext({viewport:{width,height:840},isMobile:width===360,hasTouch:width===360,acceptDownloads:true});
  const p=await c.newPage(),egress=[],writes=[];
  await c.route('**/*',route=>{
   const req=route.request(),url=req.url(),payload=req.postData()??'';
   if(/b14-data-private|B14_PRIVATE_53|900719925474099[34]|Paint(?:%2C|,)(?:%20|[ +])seal/.test(url+' '+payload))egress.push(url);
   if(!['GET','HEAD','OPTIONS'].includes(req.method())&&!url.endsWith('/api/analytics'))writes.push(url);
   return url.startsWith(origin+'/')||/^(blob:|data:)/.test(url)?route.continue():route.abort();
  });
  const input=p.locator('#everyday-input'),output=p.locator('#everyday-output');
  const waitValue=(selector,s)=>p.waitForFunction(([id,value])=>document.querySelector(id)?.value===value,[selector,s.replace(/\r\n?/g,'\n')]);
  for(const g of guides){
   const path='/utilities/'+g.tool,guide='/utilities/guides/'+g.slug,[action,format,extension,malformed]=controls[g.tool];
   assert.equal((await p.goto(origin+guide)).status(),200);
   await p.locator('main article a[href="'+path+'"]').click();await p.waitForURL(origin+path);
   await p.getByRole('button',{name:'Try sample'}).click();
   await p.waitForFunction(()=>document.querySelector('#everyday-output')?.value);
   const run=p.getByRole('button',{name:action,exact:true});
   let source=g.input;
   if(extension==='jsonl'){
    const lines=source.split('\n');
    await p.getByRole('textbox',{name:'Fields to keep (comma-separated)'}).fill(lines.shift());
    source=lines.join('\n');
   }
   await p.locator('main input[type=file]').last().setInputFiles({name:'b14-data-private.'+extension,mimeType:'text/plain',buffer:Buffer.from(source)});
   await waitValue('#everyday-input',source);
   await run.click();await waitValue('#everyday-output',g.expected);
   const download=p.waitForEvent('download');
   await p.getByRole('button',{name:'Download '+format,exact:true}).click();
   const saved=await download,chunks=[];
   for await(const chunk of await saved.createReadStream())chunks.push(chunk);
   assert.equal(saved.suggestedFilename(),'pdf-studio-'+g.tool+'.'+format.toLowerCase());
   assert.equal(Buffer.concat(chunks).toString('utf8'),g.expected);
   assert.equal(await p.locator('main a[href="'+guide+'"]').count(),1);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   await input.fill(malformed);assert.equal(await output.inputValue(),'');
   await run.click();await p.getByRole('alert').waitFor();assert.equal(await output.inputValue(),'');
   await p.getByRole('button',{name:'Try sample'}).click();
   await p.waitForFunction(()=>document.querySelector('#everyday-output')?.value);
  }
  assert.deepEqual(egress,[]);assert.deepEqual(writes,[]);
  console.log(width+'px: all six batch 14 data guides, file input and exact download bytes, recovery, no horizontal overflow or observed input egress.');
  await c.close();
 }
}finally{await browser.close();}
