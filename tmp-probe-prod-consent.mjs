import {chromium} from 'playwright-core';
const B='https://pdf-studio.in';
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
const c=await browser.newContext({viewport:{width:390,height:844}});
const p=await c.newPage();
const errs=[];p.on('pageerror',e=>errs.push(String(e).slice(0,100)));
await p.goto(B+'/read',{waitUntil:'load',timeout:60000});
await p.waitForTimeout(4000);
const b1=await p.locator('.ps-consent').count();
if(!b1){console.log('NO BANNER (consent already stored)');}
await p.locator('input[type=file]').last().setInputFiles('/tmp/two-column.pdf');
await p.waitForTimeout(6500);
const m=await p.evaluate(()=>{
  const lift=getComputedStyle(document.documentElement).getPropertyValue('--ps-consent-lift');
  const ban=document.querySelector('.ps-consent')?.getBoundingClientRect();
  const dock=document.querySelector('.rr-dock')?.getBoundingClientRect();
  const more=Array.from(document.querySelectorAll('button')).find(b=>/^More/.test((b.innerText||b.getAttribute('aria-label')||'').trim()));
  let hit='no more btn';
  if(more){const r=more.getBoundingClientRect();const el=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);hit=(el?.closest('button')?.innerText||el?.closest('button')?.getAttribute('aria-label')||el?.className||'none').toString().slice(0,30);}
  return {lift,ban:ban?{top:Math.round(ban.top),bottom:Math.round(ban.bottom)}:null,dock:dock?{top:Math.round(dock.top),bottom:Math.round(dock.bottom)}:null,hit};
});
console.log('PROD READ390',JSON.stringify(m));
await p.screenshot({path:'/downloads/live-consent-390.png'});
const more=p.getByRole('button',{name:/^More/});
await more.click({timeout:6000}).then(()=>console.log('MORE CLICK ok')).catch(e=>console.log('MORE CLICK FAIL',e.message.slice(0,50)));
await p.waitForTimeout(700);
console.log('PANEL ITEMS',await p.getByRole('button',{name:/Recognize text/}).count());
// home page
const c2=await browser.newContext({viewport:{width:390,height:844}});const p2=await c2.newPage();
await p2.goto(B+'/',{waitUntil:'load',timeout:60000});await p2.waitForTimeout(3500);
const h=await p2.evaluate(()=>{const lift=getComputedStyle(document.documentElement).getPropertyValue('--ps-consent-lift');const ban=document.querySelector('.ps-consent')?.getBoundingClientRect();const bar=document.querySelector('.mobile-bar')?.getBoundingClientRect();const a=document.querySelector('.mobile-bar>a');let hit='none';if(a){const r=a.getBoundingClientRect();const el=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);hit=(el?.closest('a,button')?.innerText||el?.className||'none').toString().slice(0,20);}return {lift,ban:ban?{top:Math.round(ban.top),bottom:Math.round(ban.bottom)}:null,bar:bar?{top:Math.round(bar.top)}:null,hit};});
console.log('PROD HOME390',JSON.stringify(h));
await p2.screenshot({path:'/downloads/live-consent-home390.png'});
console.log('ERRORS',errs.join('|')||'none');
await browser.close();
