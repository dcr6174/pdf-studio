import {chromium} from 'playwright-core';
const browser = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
async function run(width,height,shot){
  const context=await browser.newContext({viewport:{width,height}});
  const page=await context.newPage();
  const errs=[];page.on('pageerror',e=>errs.push(String(e).slice(0,160)));
  await page.goto('http://localhost:5174/tools/screenshot-beautifier',{waitUntil:'load',timeout:45000});
  await page.waitForTimeout(6000);
  await page.locator('input[type=file]').setInputFiles('/tmp/it-fixture.png');
  await page.waitForFunction(()=>{const c=document.querySelector('canvas.sb-preview');return c&&c.width>0;},{timeout:20000});
  await page.waitForTimeout(600);
  const dims=await page.evaluate(()=>{const c=document.querySelector('canvas.sb-preview');return {w:c.width,h:c.height};});
  console.log(width,'CANVAS',JSON.stringify(dims),'SIZE',await page.locator('.sb-size').innerText());
  // change padding and check the canvas resizes
  await page.locator('input[type=range]').first().fill('100');
  await page.waitForTimeout(500);
  console.log(width,'AFTER PADDING 100',JSON.stringify(await page.evaluate(()=>{const c=document.querySelector('canvas.sb-preview');return {w:c.width,h:c.height};})));
  const dl=page.waitForEvent('download',{timeout:15000}).catch(()=>null);
  await page.getByRole('button',{name:/Download PNG/}).click();
  const d=await dl; console.log(width,'DOWNLOAD',d?d.suggestedFilename():'none');
  console.log(width,'OVERFLOW',await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth));
  await page.screenshot({path:shot});
  console.log(width,'ERRORS',errs.join('|')||'none');
  await context.close();
}
await run(1232,1000,'/downloads/sb-dev-1232.png');
await run(390,844,'/downloads/sb-dev-390.png');
await browser.close();
