import {chromium} from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome', args:['--no-sandbox']});
async function check(vp, mobile, tag){
  const ctx = await b.newContext({viewport:vp, isMobile:!!mobile, hasTouch:!!mobile, acceptDownloads:true});
  const p = await ctx.newPage();
  const errs=[]; p.on('pageerror', e=>errs.push(e.message));
  p.on('console', m=>{if(m.type()==='error'&&!/clarity|analytics|googletag|400|CSP|eval/i.test(m.text()))errs.push(m.text().slice(0,120));});
  const res = await p.goto('https://pdf-studio.in/tools/poster-tiler', {waitUntil:'domcontentloaded', timeout:60000});
  console.log(tag, 'status:', res.status());
  await p.waitForTimeout(3500);
  console.log(tag, 'h1:', await p.locator('h1').first().innerText(), '| h1 count:', await p.locator('h1').count());
  console.log(tag, 'subtitle:', JSON.stringify((await p.locator('.np-heading p').innerText()).slice(0,80)));
  const [c] = await Promise.all([p.waitForEvent('filechooser',{timeout:25000}), p.getByRole('button',{name:/Choose PDF/}).click()]);
  await c.setFiles('/tmp/a3-poster.pdf');
  await p.waitForSelector('.pt-plan',{timeout:40000});
  console.log(tag, 'plan:', JSON.stringify(await p.locator('.pt-plan').innerText()));
  const dl = p.waitForEvent('download',{timeout:30000});
  await p.getByRole('button',{name:/Download sheets/}).click();
  const f = await dl; await f.saveAs('/tmp/live-out-'+tag+'.pdf');
  console.log(tag, 'download:', f.suggestedFilename());
  console.log(tag, 'hscroll:', await p.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth));
  await p.screenshot({path:'/tmp/live-poster-'+tag+'.png', fullPage:true});
  console.log(tag, 'errors:', JSON.stringify(errs.slice(0,3)));
  await ctx.close();
}
await check({width:1360,height:1000}, false, '1360');
await check({width:390,height:844}, true, '390');
await b.close();
