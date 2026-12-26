import {chromium} from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome', args:['--no-sandbox']});
for (const path of ['/', '/tools/merge-pdf', '/tools/signature-generator', '/tools/poster-tiler']){
  const ctx = await b.newContext({viewport:{width:1360,height:900}});
  const p = await ctx.newPage();
  const csp=[]; const clarity=[];
  p.on('console', m=>{ const t=m.text(); if(/Content Security Policy|script-src/i.test(t)) csp.push(t.slice(0,160)); });
  p.on('requestfailed', r=>{ if(/clarity\.ms/.test(r.url())) csp.push('FAILED '+r.url().slice(0,80)+' '+(r.failure()?.errorText||'')); });
  p.on('response', r=>{ if(/clarity\.ms/.test(r.url())) clarity.push(r.status()+' '+r.url().replace(/\?.*/,'').slice(0,90)); });
  await p.goto('https://pdf-studio.in'+path, {waitUntil:'domcontentloaded', timeout:60000});
  await p.waitForTimeout(7000);
  const has = await p.evaluate(()=>typeof window.clarity==='function');
  console.log(path, '| window.clarity:', has, '| clarity requests:', JSON.stringify(clarity.slice(0,4)), '| csp:', JSON.stringify(csp.slice(0,2)));
  await ctx.close();
}
await b.close();
