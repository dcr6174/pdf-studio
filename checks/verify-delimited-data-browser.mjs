import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {delimitedDataGuides} from '../lib/delimited-data-guides.ts';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const origin=process.argv[2];
assert.match(origin||'',/^https?:\/\//);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const width of [1366,360]){
  const context=await browser.newContext({viewport:{width,height:840},isMobile:width===360,hasTouch:width===360,acceptDownloads:true});
  const page=await context.newPage(),writes=[],leaks=[];
  await context.route('**/*',route=>{
   const req=route.request(),url=req.url();
   if(/PrivateTextNeverSentB052|fixture-b05-private|internal-deposit-secret/.test(url+' '+(req.postData()??'')))leaks.push(url);
   if(url.startsWith(origin+'/')){
    if(!['GET','HEAD','OPTIONS'].includes(req.method())&&!url.endsWith('/api/analytics'))writes.push(url);
    return route.continue();
   }
   return /^(data:|blob:)/.test(url)?route.continue():route.abort();
  });
  const input=page.locator('#everyday-input'),output=page.locator('#everyday-output'),target=page.getByLabel('Output delimiter');
  for(const guide of delimitedDataGuides){
   const path='/utilities/'+guide.tool,gpath='/utilities/guides/'+guide.slug;
   assert.equal((await page.goto(origin+gpath)).status(),200);
   await page.locator('main article a[href="'+path+'"]').click();
   await page.waitForURL(origin+path);
   await page.waitForLoadState('networkidle');
   const rules=guide.tool==='csv-field-rule-audit';
   await page.getByRole('button',{name:'Try sample'}).click();
   await page.waitForFunction(()=>document.querySelector('#everyday-output')?.value);
   const lines=guide.input.split('\n');
   const extension=rules?'json':lines[1]==='Tab'?'tsv':'csv';
   if(rules)await page.getByLabel('JSON field rules').fill(lines.shift());
   else {
    await page.getByLabel('Source delimiter').selectOption(lines.shift());
    await target.selectOption(lines.shift());
   }
   await page.locator('main input[type=file]').setInputFiles({name:'fixture-b05-private.txt',mimeType:'text/plain',buffer:Buffer.from(lines.join('\n'))});
   await page.waitForFunction(value=>document.querySelector('#everyday-input')?.value===value,lines.join('\n'));
   const run=page.getByRole('button',{name:rules?'Check field rules':'Change delimiter',exact:true});
   await run.click();
   await page.waitForFunction(value=>document.querySelector('#everyday-output')?.value===value,guide.expected.replace(/\r\n/g,'\n'));
   const download=page.waitForEvent('download');
   await page.getByRole('button',{name:'Download '+extension.toUpperCase(),exact:true}).click();
   const file=await download;const chunks=[];for await(const chunk of await file.createReadStream())chunks.push(chunk);
   assert.equal(file.suggestedFilename(),'pdf-studio-'+guide.tool+'.'+extension);
   assert.equal(Buffer.concat(chunks).toString('utf8'),guide.expected);
   assert.equal(await page.locator('main a[href="'+gpath+'"]').count(),1);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
   await input.fill(rules?'a,b\nPrivateTextNeverSentB052,other':'bad"quote,PrivateTextNeverSentB052');
   assert.equal(await output.inputValue(),'');
   await run.click();await page.getByRole('alert').waitFor();
   assert.equal(await output.inputValue(),'');
  }
  assert.deepEqual(writes,[]);assert.deepEqual(leaks,[]);
  console.log(width+'px: both workflows, all four guides, exact downloads and extension, no data egress, no horizontal overflow, invalid/stale recovery checked.');
  await context.close();
 }
}finally{await browser.close();}
