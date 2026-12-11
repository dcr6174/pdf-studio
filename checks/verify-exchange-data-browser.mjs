import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {exchangeDataGuides} from '../lib/exchange-data-guides.ts';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const origin=process.argv[2];
assert.match(origin||'',/^https?:\/\//);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
const actions={'csv-shape-audit':'Check CSV structure','json-merge-patch':'Preview merge patch','sqlite-in-clause-maker':'Make IN clause'};
try{
 for(const width of [1366,360]){
  const c=await browser.newContext({viewport:{width,height:840},isMobile:width===360,hasTouch:width===360,acceptDownloads:true});
  const p=await c.newPage(),egress=[],writes=[];
  await c.route('**/*',route=>{
   const req=route.request(),url=req.url(),payload=req.postData()??'';
   if(/b11-exchange-private|B11NoUploadValue|O.Reilly/.test(url+' '+payload))egress.push(url);
   if(!['GET','HEAD','OPTIONS'].includes(req.method())&&!url.endsWith('/api/analytics'))writes.push(url);
   return url.startsWith(origin+'/')||/^(blob:|data:)/.test(url)?route.continue():route.abort();
  });
  const input=p.locator('#everyday-input'),output=p.locator('#everyday-output');
  for(const g of exchangeDataGuides){
   const path='/utilities/'+g.tool,guide='/utilities/guides/'+g.slug;
   assert.equal((await p.goto(origin+guide)).status(),200);
   await p.locator('main article a[href="'+path+'"]').click();
   await p.waitForURL(origin+path);
   await p.getByRole('button',{name:'Try sample'}).click();
   await p.waitForFunction(()=>document.querySelector('#everyday-output')?.value);
   await p.locator('main input[type=file]').setInputFiles({name:'b11-exchange-private.txt',mimeType:'text/plain',buffer:Buffer.from(g.input)});
   await p.waitForFunction(s=>document.querySelector('#everyday-input')?.value===s,g.input);
   const run=p.getByRole('button',{name:actions[g.tool],exact:true});
   await run.click();
   await p.waitForFunction(s=>document.querySelector('#everyday-output')?.value===s,g.expected);
   const download=p.waitForEvent('download'),format=g.tool==='sqlite-in-clause-maker'?'sql':'json';
   await p.getByRole('button',{name:'Download '+format.toUpperCase(),exact:true}).click();
   const file=await download,chunks=[];for await(const chunk of await file.createReadStream())chunks.push(chunk);
   assert.equal(file.suggestedFilename(),'pdf-studio-'+g.tool+'.'+format);
   assert.equal(Buffer.concat(chunks).toString('utf8'),g.expected);
   assert.equal(await p.locator('main a[href="'+guide+'"]').count(),1);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   await input.fill('B11NoUploadValue\n"');
   assert.equal(await output.inputValue(),'');
   await run.click();
   if(g.tool==='csv-shape-audit'){
    await p.waitForFunction(()=>document.querySelector('#everyday-output')?.value.includes('close the quoted field'));
    assert.equal(JSON.parse(await output.inputValue()).status,'invalid');
   }else{
    await p.getByRole('alert').waitFor();
    assert.equal(await output.inputValue(),'');
   }
  }
  assert.deepEqual(egress,[]);assert.deepEqual(writes,[]);
  console.log(width+'px: CSV shape, JSON merge patch and SQLite text IN; exact guide files and UI, invalid recovery, no observed input egress and no overflow.');
  await c.close();
 }
}finally{await browser.close();}
