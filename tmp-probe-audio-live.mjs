import {chromium} from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome', args:['--no-sandbox']});
for (const [vp,mobile,tag] of [[{width:1360,height:1000},false,'1360'],[{width:390,height:844},true,'390']]){
  const ctx = await b.newContext({viewport:vp, isMobile:mobile, hasTouch:mobile});
  const p = await ctx.newPage();
  const errs=[]; p.on('pageerror', e=>errs.push(e.message));
  const res = await p.goto('https://pdf-studio.in/tools/pdf-to-audio', {waitUntil:'domcontentloaded', timeout:60000});
  await p.waitForTimeout(3500);
  console.log(tag,'status',res.status(),'| h1',await p.locator('h1').first().innerText(),'| count',await p.locator('h1').count());
  const [c] = await Promise.all([p.waitForEvent('filechooser',{timeout:25000}), p.getByRole('button',{name:/Choose PDF/}).click()]);
  await c.setFiles('public/test-fixtures/resize.pdf');
  await p.waitForFunction(()=>/pages,|No selectable/.test(document.querySelector('.pa-status')?.textContent||''),null,{timeout:40000});
  console.log(tag,'status text:', JSON.stringify(await p.locator('.pa-status').innerText()));
  console.log(tag,'warn:', await p.locator('.pa-warn').count(), '| play disabled:', await p.getByRole('button',{name:/^Play$/}).isDisabled());
  console.log(tag,'hscroll:', await p.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth), '| errors:', JSON.stringify(errs.slice(0,2)));
  await p.screenshot({path:'/tmp/live-audio-'+tag+'.png', fullPage:false});
  await ctx.close();
}
await b.close();
