import {chromium} from 'playwright-core';
const browser = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
const context=await browser.newContext({viewport:{width:390,height:844}});
const page=await context.newPage();
const errs=[];page.on('pageerror',e=>errs.push(String(e).slice(0,160)));
await page.goto('http://localhost:5174/tools/image-to-text',{waitUntil:'load',timeout:45000});
await page.waitForTimeout(2500);
// Favourites sheet from the bar
await page.locator('.mobile-bar button').click();
await page.waitForSelector('.mobile-bar-sheet',{timeout:10000});
console.log('sheet visible:', await page.locator('.mobile-bar-sheet').isVisible());
console.log('star this tool row:', await page.locator('.mobile-bar-here').count(), await page.locator('.mobile-bar-here').innerText().catch(()=>''));
await page.screenshot({path:'/downloads/after-bar-sheet-390.png'});
// star it, then reopen and confirm it is listed
await page.locator('.mobile-bar-here').click();
await page.waitForTimeout(300);
const listed=await page.locator('.mobile-bar-list li').count();
console.log('listed after starring:', listed, await page.locator('.mobile-bar-list li a').first().innerText().catch(()=>''));
await page.locator('.mobile-bar-close').click();
await page.waitForTimeout(300);
// drawer preferences
await page.locator('.studio-directory-control button').first().click();
await page.waitForTimeout(1200);
const prefs=await page.evaluate(()=>{const p=document.querySelector('.drawer-preferences');if(!p)return null;return {vis:getComputedStyle(p).display!=='none',rows:[...p.children].map(el=>({cls:(el.className||'').toString().split(' ')[0],w:Math.round(el.getBoundingClientRect().width),h:Math.round(el.getBoundingClientRect().height)}))};});
console.log('drawer preferences:', JSON.stringify(prefs));
await page.screenshot({path:'/downloads/after-drawer-390.png'});
console.log('errors:', errs.join('|')||'none');
await browser.close();
