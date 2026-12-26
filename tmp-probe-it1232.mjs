import {chromium} from 'playwright-core';
const browser = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
const context = await browser.newContext({viewport:{width:1232,height:1000}});
const page = await context.newPage();
const errs=[]; page.on('pageerror',e=>errs.push(String(e).slice(0,150)));
for(let i=0;i<3;i++){try{await page.goto('http://localhost:5174/tools/image-to-text',{waitUntil:'load',timeout:30000});await page.waitForSelector('input[type=file]',{timeout:20000});break;}catch(e){console.log('retry',i,String(e).slice(0,80));await page.waitForTimeout(4000);}}
await page.waitForTimeout(2500);
await page.locator('input[type=file]').setInputFiles('/tmp/it-fixture.png');
await page.waitForSelector('.it-preview',{timeout:20000});
await page.getByRole('button',{name:'Read the text'}).click();
await page.waitForSelector('.it-text',{timeout:90000});
console.log('TEXT:', JSON.stringify(await page.locator('.it-text').inputValue()));
console.log('overflow:', await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth));
await page.screenshot({path:'/downloads/it-1232-result.png'});
console.log('errors:', errs.join('|')||'none');
await browser.close();
