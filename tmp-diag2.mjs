import {chromium} from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome', args:['--no-sandbox']});
const p = await (await b.newContext({viewport:{width:1360,height:1000}})).newPage();
p.on('pageerror', e=>console.log('PAGEERROR', e.message));
await p.goto('http://localhost:5173/tools/poster-tiler', {waitUntil:'domcontentloaded'});
await p.waitForTimeout(2500);
console.log('choose btn:', await p.getByRole('button',{name:/Choose PDF/}).count());
const [chooser] = await Promise.all([
  p.waitForEvent('filechooser', {timeout:15000}),
  p.getByRole('button',{name:/Choose PDF/}).click(),
]);
await chooser.setFiles('/tmp/a3-poster.pdf');
await p.waitForTimeout(7000);
console.log('workspace?', await p.locator('.pt-workspace').count());
console.log('status:', JSON.stringify(await p.locator('.pt-status').innerText().catch(()=>'-')));
console.log('error:', JSON.stringify(await p.locator('.pt-error').innerText().catch(()=>'-')));
console.log('plan:', JSON.stringify(await p.locator('.pt-plan').innerText().catch(()=>'-')));
await p.screenshot({path:'/tmp/shot-diag2.png', fullPage:true});
await b.close();
