import {chromium} from 'playwright-core';
const browser = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
async function run(width,height,shot){
  const context=await browser.newContext({viewport:{width,height}});
  const page=await context.newPage();
  const errs=[];page.on('pageerror',e=>errs.push(String(e).slice(0,150)));
  await page.goto('https://pdf-studio.in/tools/text-case',{waitUntil:'load',timeout:45000});
  await page.waitForTimeout(6000);
  await page.locator('textarea').first().fill('the QUICK brown-fox, jumps_over the lazy dog!');
  await page.getByRole('button',{name:'snake_case'}).click();
  await page.waitForTimeout(300);
  console.log(width,'SNAKE',JSON.stringify(await page.locator('.tc-result').inputValue()));
  await page.getByRole('button',{name:'Title Case'}).click();
  await page.waitForTimeout(300);
  console.log(width,'TITLE',JSON.stringify(await page.locator('.tc-result').inputValue()));
  console.log(width,'COUNT',await page.locator('.tc-count').innerText());
  console.log(width,'OVERFLOW',await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth));
  console.log(width,'ERRORS',errs.join('|')||'none');
  await page.screenshot({path:shot});
  await context.close();
}
await run(1232,1000,'/downloads/live-tc-1232.png');
await run(390,844,'/downloads/live-tc-390.png');
await browser.close();
