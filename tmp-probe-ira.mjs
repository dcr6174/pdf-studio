import {chromium} from 'playwright-core';
const browser = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
const BASE='https://pdf-studio.in';
async function compress(page, file){
  await page.goto(BASE+'/tools/compress-pdf',{waitUntil:'load',timeout:45000});
  await page.waitForTimeout(4000);
  await page.locator('input[type=file]').first().setInputFiles(file);
  await page.waitForTimeout(1500);
  const run=page.getByRole('button',{name:/^Compress/i}).first();
  await run.click({timeout:20000}).catch(async()=>{ await page.locator('button', {hasText:/Compress/i}).first().click(); });
  await page.waitForSelector('h1#export-result-heading',{timeout:90000});
  return (await page.locator('h1#export-result-heading').innerText()).trim();
}
async function run(width,height,tag){
  const context=await browser.newContext({viewport:{width,height}});
  const page=await context.newPage();
  const dialogs=[]; const errs=[];
  page.on('dialog',async d=>{dialogs.push(d.type()+':'+d.message().slice(0,60)); await d.dismiss();});
  page.on('pageerror',e=>errs.push(String(e).slice(0,120)));
  const heading=await compress(page,'/tmp/pdfstudio/public/test-fixtures/compress-text-heavy.pdf');
  console.log(tag,'COMPRESS HEADING',JSON.stringify(heading));
  await page.screenshot({path:'/downloads/ira-result-'+width+'.png'});
  // Navigate away: a leave prompt would arrive as a dialog.
  await page.goto(BASE+'/',{waitUntil:'load',timeout:45000}).catch(e=>errs.push('nav '+String(e).slice(0,60)));
  await page.waitForTimeout(2500);
  const body=await page.locator('body').innerText();
  const banner=/open file closed|add it again|Your open file/i.test(body);
  console.log(tag,'DIALOGS',JSON.stringify(dialogs),'HOMEPAGE BANNER',banner);
  await page.screenshot({path:'/downloads/ira-home-'+width+'.png'});
  console.log(tag,'ERRORS',errs.join('|')||'none');
  await context.close();
}
const W=Number(process.env.W||1232);
await run(W,W===390?844:1000,String(W));
// The branch where nothing can shrink.
if(process.env.NOSHRINK){
{
  const context=await browser.newContext({viewport:{width:1232,height:1000}});
  const page=await context.newPage();
  const heading=await compress(page,'/tmp/blank-one-page.pdf');
  console.log('NOSHRINK HEADING',JSON.stringify(heading));
  await page.screenshot({path:'/downloads/ira-noshrink.png'});
  await context.close();
}
}
await browser.close();
