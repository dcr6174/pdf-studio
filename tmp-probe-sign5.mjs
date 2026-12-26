import {chromium} from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome', args:['--no-sandbox']});
for (const [vp,mobile,tag] of [[{width:1360,height:1000},false,'1360'],[{width:390,height:844},true,'390']]){
  const ctx = await b.newContext({viewport:vp, isMobile:mobile, hasTouch:mobile});
  const p = await ctx.newPage();
  const errs=[];
  p.on('pageerror', e=>errs.push('PAGEERROR: '+e.message));
  p.on('console', m=>{if(m.type()==='error' && !/clarity|bing|400|CSP|violates/.test(m.text()))errs.push('CONSOLE: '+m.text().slice(0,140));});
  await p.goto('https://pdf-studio.in/tools/sign-pdf', {waitUntil:'domcontentloaded', timeout:60000});
  await p.waitForTimeout(3000);
  const [c] = await Promise.all([p.waitForEvent('filechooser',{timeout:20000}), p.getByRole('button',{name:/Choose files/i}).click()]);
  await c.setFiles('/tmp/a3-poster.pdf');
  await p.waitForTimeout(4500);
  const add = p.getByRole('button',{name:/Add a signature/i}).first();
  console.log(tag,'add count:', await add.count());
  if (await add.count()){
    await add.click({timeout:15000}).catch(e=>console.log(tag,'click failed',e.message.split('\n')[0]));
    await p.waitForTimeout(2500);
  }
  const dialogs = await p.locator('[role=dialog]').count();
  const focused = await p.evaluate(()=>{const el=document.activeElement; return el? (el.tagName+' '+(el.getAttribute('aria-label')||el.getAttribute('placeholder')||el.className||'')).slice(0,60):'none';});
  console.log(tag,'dialogs:',dialogs,'| focused:',focused,'| errors:',JSON.stringify(errs.slice(0,3)));
  await p.screenshot({path:'/tmp/sign-'+tag+'.png', fullPage:false});
  await ctx.close();
}
await b.close();
