import {chromium} from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome', args:['--no-sandbox']});
const p = await (await b.newContext({viewport:{width:1360,height:1000}})).newPage();
const errs=[];
p.on('pageerror', e=>errs.push('PAGEERROR: '+e.message));
p.on('console', m=>{if(m.type()==='error' && !/clarity|bing|400/.test(m.text()))errs.push('CONSOLE: '+m.text().slice(0,200));});
await p.goto('https://pdf-studio.in/tools/sign-pdf', {waitUntil:'domcontentloaded', timeout:60000});
await p.waitForTimeout(3000);
const [c] = await Promise.all([p.waitForEvent('filechooser',{timeout:20000}), p.locator('input[type=file]').first().click({force:true})]).catch(async()=>{
  return [null];
});
if (c) await c.setFiles('/tmp/a3-poster.pdf');
await p.waitForTimeout(4000);
const labels = (await p.getByRole('button').allInnerTexts()).map(t=>t.trim()).filter(Boolean);
console.log('buttons:', JSON.stringify(labels.slice(0,20)));
const add = p.getByRole('button', {name:/Add a signature/i}).first();
console.log('add count:', await add.count());
if (await add.count()) { await add.click({timeout:10000}); await p.waitForTimeout(2000); }
console.log('errors:', JSON.stringify(errs.slice(0,5)));
await p.screenshot({path:'/tmp/sign-after.png', fullPage:false});
await b.close();
