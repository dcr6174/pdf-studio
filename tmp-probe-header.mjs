import {chromium} from 'playwright-core';
const browser = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
async function probe(url,width,height,shot){
  const context=await browser.newContext({viewport:{width,height}});
  const page=await context.newPage();
  const errs=[]; page.on('pageerror',e=>errs.push(String(e).slice(0,160)));
  await page.goto(url,{waitUntil:'load',timeout:45000});
  await page.waitForTimeout(2500);
  const info=await page.evaluate(()=>{
    const h=document.querySelector('header.studio-header');
    const rect=(el)=>el?{w:Math.round(el.getBoundingClientRect().width),h:Math.round(el.getBoundingClientRect().height),vis:getComputedStyle(el).display!=='none'}:null;
    const row=h?.querySelector('.header-end');
    const controls=row?[...row.children].filter(el=>getComputedStyle(el).display!=='none').map(el=>({cls:(el.className||'').toString().split(' ')[0],...rect(el)})):[];
    const bar=document.querySelector('.mobile-bar');
    const barItems=bar?[...bar.children].map(el=>rect(el)):[];
    const drawer=h?.querySelector('.studio-directory-control');
    return {headerH:rect(h)?.h, headerW:rect(h)?.w, controls, menu:rect(drawer), bar:rect(bar), barItems, overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth};
  });
  console.log(width,url,JSON.stringify(info),'errors:',errs.join('|')||'none');
  await page.screenshot({path:shot,clip:{x:0,y:0,width:Number(width),height:200}});
  // full viewport shot for the bar
  await page.screenshot({path:shot.replace('.png','-full.png')});
  await context.close();
}
await probe('http://localhost:5174/',390,844,'/downloads/after-home-390.png');
await probe('http://localhost:5174/tools/image-to-text',390,844,'/downloads/after-tool-390.png');
await probe('http://localhost:5174/',1232,900,'/downloads/after-home-1232.png');
await browser.close();
