import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {dataPointerRangeGuides} from '../lib/data-pointer-range-guides.ts';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const origin=process.argv[2];
assert.match(origin||'',/^https?:\/\//);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
const actions={'csv-range-overlap-audit':'Find range overlaps','json-pointer-extract':'Extract JSON value','json-pointer-unflatten':'Rebuild JSON'};
try{
 for(const width of [1366,360]){
  const c=await browser.newContext({viewport:{width,height:840},isMobile:width===360,hasTouch:width===360,acceptDownloads:true});
  const p=await c.newPage(),egress=[],writes=[];
  await c.route('**/*',route=>{
   const req=route.request(),url=req.url(),payload=req.postData()??'';
   if(/b10-pointer-private|B10ConfidentialToken|internalNote/.test(url+' '+payload))egress.push(url);
   if(!['GET','HEAD','OPTIONS'].includes(req.method())&&!url.endsWith('/api/analytics'))writes.push(url);
   return url.startsWith(origin+'/')||/^(blob:|data:)/.test(url)?route.continue():route.abort();
  });
  const input=p.locator('#everyday-input'),output=p.locator('#everyday-output');
  for(const g of dataPointerRangeGuides){
   const path='/utilities/'+g.tool,guide='/utilities/guides/'+g.slug;
   assert.equal((await p.goto(origin+guide)).status(),200);
   await p.locator('main article a[href="'+path+'"]').click();
   await p.waitForURL(origin+path);
   await p.getByRole('button',{name:'Try sample'}).click();
   await p.waitForFunction(()=>document.querySelector('#everyday-output')?.value);
   const rows=g.input.split('\n');
   if(g.tool==='csv-range-overlap-audit'){
    for(const label of ['Resource header','Start header','End header'])await p.getByLabel(label,{exact:true}).fill(rows.shift());
   }
   const content=rows.join('\n');
   await p.locator('main input[type=file]').setInputFiles({name:'b10-pointer-private.txt',mimeType:'text/plain',buffer:Buffer.from(content)});
   await p.waitForFunction(want=>document.querySelector('#everyday-input')?.value===want,content);
   const run=p.getByRole('button',{name:actions[g.tool],exact:true});
   await run.click();
   await p.waitForFunction(want=>document.querySelector('#everyday-output')?.value===want,g.expected);
   const pending=p.waitForEvent('download');
   await p.getByRole('button',{name:'Download JSON',exact:true}).click();
   const file=await pending,chunks=[];
   for await(const part of await file.createReadStream())chunks.push(part);
   assert.equal(file.suggestedFilename(),'pdf-studio-'+g.tool+'.json');
   assert.equal(Buffer.concat(chunks).toString('utf8'),g.expected);
   assert.equal(await p.locator('main a[href="'+guide+'"]').count(),1);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   await input.fill('B10ConfidentialToken\n"');
   assert.equal(await output.inputValue(),'');
   await run.click();
   await p.getByRole('alert').waitFor();
   assert.equal(await output.inputValue(),'');
  }
  assert.deepEqual(egress,[]);
  assert.deepEqual(writes,[]);
  await c.close();
  console.log(width+'px: JSON unflatten/extract and CSV overlap, six linked worked guides, exact downloads, invalid recovery, no horizontal overflow and no observed source egress.');
 }
}finally{await browser.close();}
