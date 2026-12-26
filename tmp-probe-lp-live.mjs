import {chromium} from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome', args:['--no-sandbox']});
for (const [vp, mobile, tag] of [[{width:1360,height:1000},false,'1360'],[{width:390,height:844},true,'390']]){
  const ctx = await b.newContext({viewport:vp, isMobile:mobile, hasTouch:mobile, acceptDownloads:true});
  const p = await ctx.newPage();
  const errs=[]; p.on('pageerror', e=>errs.push(e.message));
  const res = await p.goto('https://pdf-studio.in/tools/large-print-pdf', {waitUntil:'domcontentloaded', timeout:60000});
  await p.waitForTimeout(3500);
  console.log(tag, 'status', res.status(), '| h1', await p.locator('h1').first().innerText(), '| count', await p.locator('h1').count());
  const [c] = await Promise.all([p.waitForEvent('filechooser',{timeout:25000}), p.getByRole('button',{name:/Choose PDF/}).click()]);
  await c.setFiles('/tmp/good-fixture.pdf');
  await p.waitForSelector('.lp-done',{timeout:60000});
  console.log(tag, 'done:', (await p.locator('.lp-done p').innerText()).replace(/\n/g,' '));
  const dl = p.waitForEvent('download',{timeout:30000});
  await p.getByRole('button',{name:/Download large print PDF/}).click();
  const f = await dl; await f.saveAs('/tmp/live-lp-'+tag+'.pdf');
  console.log(tag, 'download:', f.suggestedFilename());
  console.log(tag, 'hscroll:', await p.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth), '| errors:', JSON.stringify(errs.slice(0,2)));
  await p.screenshot({path:'/tmp/live-lp-'+tag+'.png', fullPage:false});
  await ctx.close();
}
await b.close();
