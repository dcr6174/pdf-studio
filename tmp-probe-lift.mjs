import {chromium} from 'playwright-core';
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
const context=await browser.newContext({viewport:{width:390,height:844}});
const page=await context.newPage();
await page.goto('http://localhost:5174/read',{waitUntil:'load',timeout:60000});
await page.waitForTimeout(4000);
const dump=await page.evaluate(()=>{
  const out=[];
  for(const node of document.body.querySelectorAll('*')){
    const s=getComputedStyle(node);
    if(s.position!=='fixed'&&s.position!=='sticky')continue;
    const b=node.getBoundingClientRect();
    if(b.height<10)continue;
    out.push({cls:(node.className||'').toString().slice(0,40),pos:s.position,h:Math.round(b.height),w:Math.round(b.width),bottom:Math.round(b.bottom),z:s.zIndex});
  }
  return {lift:getComputedStyle(document.documentElement).getPropertyValue('--ps-consent-lift'),ih:window.innerHeight,fixed:out};
});
console.log('LIFT',JSON.stringify(dump.lift),'IH',dump.ih);
for(const f of dump.fixed)console.log('FIXED',JSON.stringify(f));
const banner=await page.locator('.ps-consent').boundingBox().catch(()=>null);
console.log('BANNER',banner?JSON.stringify({top:Math.round(banner.y),bottom:Math.round(banner.y+banner.height)}):'none');
const more=page.getByRole('button',{name:/^More/});
console.log('MORE',await more.count()?JSON.stringify(await more.boundingBox().then(b=>({top:Math.round(b.y),bottom:Math.round(b.y+b.height)}))):'none');
const clickable=await page.evaluate(()=>{const b=document.querySelector('.rr-dock button');if(!b)return 'no dock button';const r=b.getBoundingClientRect();const el=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return el?(el.className||el.tagName).toString().slice(0,50):'none';});
console.log('HIT AT DOCK BUTTON CENTER',clickable);
await page.screenshot({path:'/downloads/lift-before-390.png'});
await browser.close();
