import {chromium} from 'playwright-core';
const browser = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
const url=process.env.LIVE?'https://pdf-studio.in/tools/hash-generator':'http://localhost:5174/tools/hash-generator';
async function run(width,height,shot){
  const context=await browser.newContext({viewport:{width,height}});
  const page=await context.newPage();
  const errs=[];page.on('pageerror',e=>errs.push(String(e).slice(0,150)));
  await page.goto(url,{waitUntil:'load',timeout:45000});
  await page.waitForTimeout(process.env.LIVE?4000:6000);
  await page.locator('textarea').fill('abc');
  await page.getByRole('button',{name:'Hash the text'}).click();
  await page.waitForFunction(()=>{const o=document.querySelector('.hs-digest');return o&&o.textContent.length>40;},{timeout:20000});
  console.log(width,'SHA256',JSON.stringify(await page.locator('.hs-digest').innerText()));
  console.log(width,'STATUS',await page.locator('.hs-status').innerText());
  await page.getByRole('button',{name:'SHA-512'}).click();
  await page.waitForTimeout(300);
  console.log(width,'AFTER SWITCH',JSON.stringify((await page.locator('.hs-digest').innerText()).slice(0,20)));
  await page.getByRole('button',{name:'SHA-256'}).click();
  await page.getByRole('button',{name:'Hash the text'}).click();
  await page.waitForFunction(()=>{const o=document.querySelector('.hs-digest');return o&&o.textContent.length>40;},{timeout:20000});
  console.log(width,'OVERFLOW',await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth));
  console.log(width,'ERRORS',errs.join('|')||'none');
  await page.screenshot({path:shot});
  await context.close();
}
await run(1232,1000,process.env.LIVE?'/downloads/live-hs-1232.png':'/downloads/hs-dev-1232.png');
await run(390,844,process.env.LIVE?'/downloads/live-hs-390.png':'/downloads/hs-dev-390.png');
await browser.close();
