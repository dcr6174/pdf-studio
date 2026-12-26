import {chromium} from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome', args:['--no-sandbox']});
const p = await (await b.newContext({viewport:{width:1360,height:1000}})).newPage();
const errs=[];
p.on('pageerror', e=>errs.push('PAGEERROR: '+e.message));
p.on('console', m=>{if(m.type()==='error' && !/clarity|bing|400|CSP/.test(m.text()))errs.push('CONSOLE: '+m.text().slice(0,200));});
await p.goto('https://pdf-studio.in/tools/sign-pdf', {waitUntil:'domcontentloaded', timeout:60000});
await p.waitForTimeout(3000);
const [c] = await Promise.all([
  p.waitForEvent('filechooser', {timeout:20000}),
  p.getByRole('button', {name:/Choose files/i}).click(),
]);
await c.setFiles('/tmp/a3-poster.pdf');
await p.waitForTimeout(5000);
const labels = (await p.getByRole('button').allInnerTexts()).map(t=>t.trim().replace(/\s+/g,' ')).filter(Boolean);
console.log('buttons after upload:', JSON.stringify(labels.slice(0,25)));
console.log('errors after upload:', JSON.stringify(errs.slice(0,3)));
const add = p.getByRole('button', {name:/Add a signature/i}).first();
console.log('add count:', await add.count());
if (await add.count()) {
  await add.click({timeout:10000}).catch(e=>console.log('click err:', e.message.split('\n')[0]));
  await p.waitForTimeout(2500);
  console.log('errors after click:', JSON.stringify(errs.slice(0,5)));
  const picker = await p.locator('[role=dialog], .signature-picker, .sign-picker, .signature-settings').count();
  console.log('picker nodes:', picker);
  const focused = await p.evaluate(()=>{const el=document.activeElement; return el? (el.tagName+' '+(el.getAttribute('aria-label')||el.getAttribute('placeholder')||el.className||'')).slice(0,80):'none';});
  console.log('focused:', focused);
}
await p.screenshot({path:'/tmp/sign-after.png', fullPage:false});
await b.close();
