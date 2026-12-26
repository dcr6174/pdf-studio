import {chromium} from 'playwright-core';
const B='http://localhost:5174';
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
async function fresh(w,h){const c=await browser.newContext({viewport:{width:w,height:h}});return [c,await c.newPage()];}
function ov(a,b){return !(a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom);}
// 1) reader at 390 with a document loaded
{
  const [c,p]=await fresh(390,844);
  await p.goto(B+'/read',{waitUntil:'load',timeout:60000});
  await p.waitForTimeout(3500);
  await p.locator('input[type=file]').last().setInputFiles('/tmp/two-column.pdf');
  await p.waitForTimeout(6000);
  const lift=await p.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--ps-consent-lift'));
  const banner=await p.locator('.ps-consent').boundingBox();
  const dock=await p.locator('.rr-dock').boundingBox();
  const more=p.getByRole('button',{name:/^More/});
  const mb=await more.boundingBox();
  const hit=await p.evaluate(([x,y])=>{const el=document.elementFromPoint(x,y);return el?(el.closest('button')?.innerText||el.className||el.tagName).toString().slice(0,40):'none';},[mb.x+mb.width/2,mb.y+mb.height/2]);
  console.log('READ390 lift',lift,'banner',JSON.stringify({top:Math.round(banner.y),bottom:Math.round(banner.y+banner.height)}),'dock',JSON.stringify({top:Math.round(dock.y),bottom:Math.round(dock.y+dock.height)}),'overlap',ov(banner,dock),'hitAtMore',JSON.stringify(hit));
  await more.click({timeout:5000}).then(()=>console.log('MORE CLICK ok')).catch(e=>console.log('MORE CLICK FAIL',e.message.slice(0,60)));
  await p.waitForTimeout(600);
  const panel=await p.getByRole('button',{name:/Recognize text/}).count();
  console.log('PANEL OPEN',panel);
  await p.screenshot({path:'/downloads/lift-after-390.png'});
  await c.close();
}
// 2) tool page + home at 390
for (const path of ['/merge-pdf','/']) {
  const [c,p]=await fresh(390,844);
  await p.goto(B+path,{waitUntil:'load',timeout:60000});
  await p.waitForTimeout(3500);
  const lift=await p.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--ps-consent-lift'));
  const banner=await p.locator('.ps-consent').boundingBox().catch(()=>null);
  const bar=await p.locator('.mobile-bar').boundingBox().catch(()=>null);
  console.log(path,'lift',lift,'bannerBottom',banner?Math.round(banner.y+banner.height):'none','barTop',bar?Math.round(bar.y):'none','overlap',banner&&bar?ov(banner,bar):'n/a');
  if(path==='/'){const hit=await p.evaluate(()=>{const b=document.querySelector('.mobile-bar>a');if(!b)return 'no bar';const r=b.getBoundingClientRect();const el=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return (el?.closest('a,button')?.innerText||el?.className||'none').toString().slice(0,30);});console.log('  hitAtBarLink',JSON.stringify(hit));}
  await p.screenshot({path:'/downloads/lift'+path.replace(/\//g,'-')+'-390.png'});
  await c.close();
}
// 3) desktop unchanged
{
  const [c,p]=await fresh(1232,1000);
  await p.goto(B+'/read',{waitUntil:'load',timeout:60000});
  await p.waitForTimeout(3000);
  const lift=await p.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--ps-consent-lift'));
  const banner=await p.locator('.ps-consent').boundingBox();
  console.log('READ1232 lift',lift,'bannerBottom',Math.round(banner.y+banner.height),'viewport',1000);
  await c.close();
}
await browser.close();
