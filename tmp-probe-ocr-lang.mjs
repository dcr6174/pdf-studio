import {chromium} from 'playwright-core';
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
const context=await browser.newContext({viewport:{width:1232,height:1000}});
const page=await context.newPage();
const errs=[];page.on('pageerror',e=>errs.push(String(e).slice(0,150)));
async function openOcr(file){
  await page.getByRole('button',{name:'More'}).click();
  await page.waitForTimeout(700);
  await page.getByRole('button',{name:/Recognize text/}).click();
  await page.waitForTimeout(1000);
}
await page.goto('http://localhost:5174/read',{waitUntil:'load',timeout:60000});
await page.waitForTimeout(6000);
await page.locator('input[type=file]').first().setInputFiles('/tmp/rotated-scan.pdf');
await page.waitForTimeout(6000);
await openOcr();
// Language is a select in the OCR panel.
const select=page.locator('select').filter({hasText:/Telugu/}).first();
console.log('LANG SELECT COUNT',await select.count());
await select.selectOption({label:'Telugu'}).catch(async()=>{await select.selectOption('te').catch(()=>{});});
await page.waitForTimeout(500);
console.log('SET TO',await select.inputValue().catch(()=>'unknown'));
await page.getByRole('button',{name:'Close panel'}).click().catch(()=>{});
await page.waitForTimeout(800);
// Open a different document.
await page.getByRole('button',{name:'More'}).click();
await page.waitForTimeout(600);
await page.getByRole('button',{name:/Open another file/}).click().catch(()=>{});
await page.waitForTimeout(800);
await page.locator('input[type=file]').last().setInputFiles('/tmp/two-column.pdf');
await page.waitForTimeout(7000);
await openOcr();
const select2=page.locator('select').filter({hasText:/Telugu/}).first();
console.log('AFTER NEW DOC',await select2.inputValue().catch(()=>'unknown'));
console.log('ERRORS',errs.join('|')||'none');
await page.screenshot({path:'/downloads/reader-ocr-lang.png'});
await browser.close();
