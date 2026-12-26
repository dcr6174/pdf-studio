import {chromium} from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome', args:['--no-sandbox']});
const p = await (await b.newContext({viewport:{width:1360,height:1000}, acceptDownloads:true})).newPage();
p.on('pageerror', e=>console.log('PAGEERROR', e.message));
await p.goto('http://localhost:5173/tools/poster-tiler', {waitUntil:'domcontentloaded'});
await p.waitForTimeout(4000);
const btn = p.getByRole('button',{name:/Choose PDF/});
console.log('count:', await btn.count(), 'visible:', await btn.isVisible(), 'enabled:', await btn.isEnabled());
for (let attempt=1; attempt<=3; attempt++){
  try{
    const [c] = await Promise.all([p.waitForEvent('filechooser',{timeout:8000}), btn.click()]);
    console.log('chooser on attempt', attempt);
    await c.setFiles('/tmp/a3-poster.pdf');
    break;
  }catch(e){ console.log('attempt', attempt, 'failed:', e.message.split('\n')[0]); }
}
await p.waitForTimeout(8000);
console.log('plan:', JSON.stringify(await p.locator('.pt-plan').innerText().catch(()=>'-')));
console.log('status:', JSON.stringify(await p.locator('.pt-status').innerText().catch(()=>'-')));
console.log('error:', JSON.stringify(await p.locator('.pt-error').innerText().catch(()=>'-')));
await b.close();
