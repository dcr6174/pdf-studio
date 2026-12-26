import {chromium} from 'playwright-core';
const browser = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
const url=process.env.LIVE?'https://pdf-studio.in/tools/timestamp-converter':'http://localhost:5174/tools/timestamp-converter';
async function run(width,height,shot){
  const context=await browser.newContext({viewport:{width,height}});
  const page=await context.newPage();
  const errs=[];page.on('pageerror',e=>errs.push(String(e).slice(0,150)));
  await page.goto(url,{waitUntil:'load',timeout:45000});
  await page.waitForTimeout(process.env.LIVE?4000:4500);
  await page.locator('.ts-field input').fill('1700000000');
  await page.waitForTimeout(600);
  const rows=await page.locator('.ts-row').evaluateAll(els=>els.map(el=>[el.querySelector('dt').textContent, el.querySelector('dd span').textContent]));
  console.log(width,'ROWS',JSON.stringify(rows));
  await page.locator('.ts-field input').fill('not a date');
  await page.waitForTimeout(400);
  console.log(width,'ERROR',await page.locator('.ts-error').innerText().catch(()=>'none'));
  await page.locator('.ts-field input').fill('1700000000');
  await page.waitForTimeout(400);
  console.log(width,'OVERFLOW',await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth));
  console.log(width,'ERRORS',errs.join('|')||'none');
  await page.screenshot({path:shot});
  await context.close();
}
const W=Number(process.env.W||1232);
await run(W,W===390?844:1000,process.env.LIVE?'/downloads/live-ts-'+W+'.png':'/downloads/ts-dev-'+W+'.png');
await browser.close();
