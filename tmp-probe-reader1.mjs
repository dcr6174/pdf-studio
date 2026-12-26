import {chromium} from 'playwright-core';
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
const context=await browser.newContext({viewport:{width:1232,height:1000}});
const page=await context.newPage();
const errs=[];page.on('pageerror',e=>errs.push(String(e).slice(0,150)));
await page.goto('http://localhost:5174/read',{waitUntil:'load',timeout:60000});
await page.waitForTimeout(6000);
console.log('URL',page.url());
const inputs=await page.locator('input[type=file]').count();
console.log('file inputs',inputs);
if(inputs){
  await page.locator('input[type=file]').first().setInputFiles('/tmp/two-column.pdf');
  await page.waitForTimeout(8000);
}
const buttons=await page.locator('button').evaluateAll(els=>els.map(el=>(el.getAttribute('aria-label')||el.textContent||'').trim()).filter(Boolean).slice(0,60));
console.log('BUTTONS',JSON.stringify(buttons));
await page.screenshot({path:'/downloads/reader-open-1232.png'});
console.log('ERRORS',errs.join('|')||'none');
await browser.close();
