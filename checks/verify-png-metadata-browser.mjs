import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?join(process.env.PLAYWRIGHT_MODULE,'index.mjs'):'playwright');
const host=(process.argv[2]??'http://127.0.0.1:4517').replace(/\/$/,'');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const width of [360,1366]){
  const page=await browser.newPage({viewport:{width,height:800},acceptDownloads:true});
  let writes=0;
  page.on('request',r=>{if(!['GET','HEAD','OPTIONS'].includes(r.method()))writes++;});
  page.on('pageerror',error=>console.error(error));
  assert.equal((await page.goto(host+'/utilities/png-metadata-audit')).status(),200);
  await page.getByRole('heading',{name:'Inspect PNG metadata',exact:true}).waitFor({timeout:20000});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.getByRole('button',{name:'Try sample'}).click();
  await page.getByRole('status').getByText('Result ready.').waitFor();
  const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Download file'}).click()]);
  assert.equal(download.suggestedFilename(),'pdf-studio-png-metadata-report.json');
  const report=JSON.parse(await readFile(await download.path(),'utf8'));
  assert.equal(report.textChunks,2);
  assert.ok(!JSON.stringify(report).includes('Fictional sample note'));
  const input=page.locator('input[type=file]');
  const go=page.getByRole('button',{name:'Inspect PNG chunks'});
  await input.setInputFiles('public/samples/png-profile-sample-v1.png');
  assert.equal(await page.getByRole('textbox',{name:'Result'}).inputValue(),'');
  await go.click();
  await page.getByRole('status').getByText('Result ready.').waitFor();
  assert.equal(JSON.parse(await page.getByRole('textbox',{name:'Result'}).inputValue()).colorChunks,2);
  await input.setInputFiles({name:'invalid.png',mimeType:'image/png',buffer:Buffer.from('not a valid PNG')});
  await go.click();
  assert.match(await page.getByRole('alert').textContent(),/PNG signature/);
  assert.ok(await page.getByRole('button',{name:'Download report'}).isDisabled());
  for(const [slug,expected] of [['check-a-png-for-embedded-text','"textChunks": 2'],['check-png-color-tags-after-export','"colorChunks": 2']]){
   const guide='/utilities/guides/'+slug;
   assert.equal(await page.locator('a[href="'+guide+'"]').count(),1);
   assert.equal((await page.goto(host+guide)).status(),200);
   await page.getByText(expected,{exact:true}).waitFor();
   const asset=await page.getByRole('link',{name:/^Download PNG/}).getAttribute('href');
   assert.ok(asset?.startsWith('/samples/'));
   const response=await page.request.get(host+asset);
   assert.equal(response.status(),200);
   assert.equal((await response.body()).subarray(0,8).toString('hex'),'89504e470d0a1a0a');
   assert.equal(await page.locator('a[href="/utilities/png-metadata-audit"]').count(),1);
   if(slug==='check-a-png-for-embedded-text')await page.goto(host+'/utilities/png-metadata-audit');
  }
  assert.equal(writes,0);
  await page.close();
 }
 console.log('PNG metadata tool + two guide flows passed at 360 and 1366 px, report download and no writes.');
}finally{await browser.close();}
