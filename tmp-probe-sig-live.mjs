import {chromium} from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome', args:['--no-sandbox']});
for (const [vp, mobile, tag] of [[{width:1360,height:1000},false,'1360'],[{width:390,height:844},true,'390']]){
  const ctx = await b.newContext({viewport:vp, isMobile:mobile, hasTouch:mobile, acceptDownloads:true});
  const p = await ctx.newPage();
  const errs=[]; p.on('pageerror', e=>errs.push(e.message));
  const res = await p.goto('https://pdf-studio.in/tools/signature-generator', {waitUntil:'domcontentloaded', timeout:60000});
  await p.waitForTimeout(3500);
  console.log(tag, 'status', res.status(), '| h1', await p.locator('h1').first().innerText(), '| count', await p.locator('h1').count());
  await p.getByRole('tab',{name:/Type/}).click();
  await p.locator('.sm-field input').fill('Chandu Reddy');
  await p.waitForTimeout(1500);
  const dl = p.waitForEvent('download',{timeout:30000});
  await p.getByRole('button',{name:/Download PNG/}).click();
  const f = await dl; await f.saveAs('/tmp/live-sig-'+tag+'.png');
  console.log(tag, 'download:', f.suggestedFilename());
  console.log(tag, 'status:', JSON.stringify(await p.locator('.sm-status').innerText()));
  console.log(tag, 'hscroll:', await p.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth), '| errors:', JSON.stringify(errs.slice(0,2)));
  await p.screenshot({path:'/tmp/live-sig-'+tag+'.png.page.png', fullPage:false});
  await ctx.close();
}
await b.close();
