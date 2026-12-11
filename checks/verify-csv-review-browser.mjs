import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {csvReviewGuides} from '../lib/csv-review-guides.ts';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const origin=process.argv[2];
assert.match(origin||'',/^https?:\/\//);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
const settings={
 'csv-sequence-gap-report':['ID header','Expected first ID','Expected last ID'],
 'csv-key-conflict-audit':['Key headers','Fields that should agree'],
 'mock-csv-generator':['Synthetic record count','Seed'],
};
try{
 for(const width of [1366,360]){
  const context=await browser.newContext({viewport:{width,height:844},isMobile:width===360,hasTouch:width===360,acceptDownloads:true});
  const page=await context.newPage(),leaks=[],writes=[];
  await context.route('**/*',route=>{
   const req=route.request(),url=req.url(),body=req.postData()??'';
   if(/b09-private-name|B09NeverSendInput|NeverUploadSourceText/.test(url+' '+body))leaks.push(url);
   if(!['GET','HEAD','OPTIONS'].includes(req.method())&&!url.endsWith('/api/analytics'))writes.push(url);
   return url.startsWith(origin+'/')||/^(blob:|data:)/.test(url)?route.continue():route.abort();
  });
  const input=page.locator('#everyday-input'),output=page.locator('#everyday-output');
  for(const guide of csvReviewGuides){
   const path='/utilities/'+guide.tool,gpath='/utilities/guides/'+guide.slug;
   assert.equal((await page.goto(origin+gpath)).status(),200);
   await page.locator('main article a[href="'+path+'"]').click();
   await page.waitForURL(origin+path);
   await page.getByRole('button',{name:'Try sample'}).click();
   await page.waitForFunction(()=>document.querySelector('#everyday-output')?.value);
   const values=guide.input.split('\n');
   for(const label of settings[guide.tool])await page.getByLabel(label,{exact:true}).fill(values.shift());
   const source=values.join('\n');
   await page.locator('main input[type=file]').setInputFiles({name:'b09-private-name.csv',mimeType:'text/csv',buffer:Buffer.from(source)});
   await page.waitForFunction(s=>document.querySelector('#everyday-input')?.value===s,source.replace(/\r\n?/g,'\n'));
   const run=page.getByRole('button',{name:'Run tool',exact:true});
   await run.click();
   await page.waitForFunction(s=>document.querySelector('#everyday-output')?.value===s,guide.expected.replace(/\r\n/g,'\n'));
   const format=guide.tool==='mock-csv-generator'?'csv':'json',download=page.waitForEvent('download');
   await page.getByRole('button',{name:'Download '+format.toUpperCase(),exact:true}).click();
   const file=await download,chunks=[];for await(const chunk of await file.createReadStream())chunks.push(chunk);
   assert.equal(file.suggestedFilename(),'pdf-studio-'+guide.tool+'.'+format);
   assert.equal(Buffer.concat(chunks).toString('utf8'),guide.expected);
   assert.equal(await page.locator('main a[href="'+gpath+'"]').count(),1);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
   await input.fill('NeverUploadSourceText,b\n"B09NeverSendInput');
   assert.equal(await output.inputValue(),'');
   await run.click();
   await page.getByRole('alert').waitFor();
   assert.equal(await output.inputValue(),'');
  }
  assert.deepEqual(writes,[]);
  assert.deepEqual(leaks,[]);
  console.log(width+'px: three CSV tools, six guides, exact downloads, schema/field controls, invalid/stale recovery, no horizontal overflow and no observed input egress.');
  await context.close();
 }
}finally{await browser.close();}
