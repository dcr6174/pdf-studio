import {chromium} from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome', args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
for (const [vp,mobile,tag] of [[{width:1360,height:1000},false,'1360'],[{width:390,height:844},true,'390']]){
  const ctx = await b.newContext({viewport:vp, isMobile:mobile, hasTouch:mobile});
  const p = await ctx.newPage();
  const errs=[]; p.on('pageerror', e=>errs.push(e.message));
  await p.goto('http://localhost:5173/tools/pdf-to-audio', {waitUntil:'domcontentloaded'});
  await p.waitForTimeout(4000);
  console.log(tag,'h1:', await p.locator('h1').first().innerText(), '| count:', await p.locator('h1').count());
  const [c] = await Promise.all([p.waitForEvent('filechooser',{timeout:25000}), p.getByRole('button',{name:/Choose PDF/}).click()]);
  await c.setFiles('public/test-fixtures/resize.pdf');
  await p.waitForFunction(()=>/pages,|No selectable/.test(document.querySelector('.pa-status')?.textContent||''),null,{timeout:40000});
  console.log(tag,'status:', JSON.stringify(await p.locator('.pa-status').innerText()));
  console.log(tag,'voices:', await p.locator('.pa-field select option').allInnerTexts());
  console.log(tag,'warn visible:', await p.locator('.pa-warn').count());
  console.log(tag,'play disabled:', await p.getByRole('button',{name:/^Play$/}).isDisabled());
  await p.locator('.pa-field input').fill('1-2');
  console.log(tag,'range ok');
  await p.screenshot({path:'/tmp/audio-'+tag+'.png', fullPage:false});
  console.log(tag,'hscroll:', await p.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth), '| errors:', JSON.stringify(errs.slice(0,2)));
  await ctx.close();
}
await b.close();
