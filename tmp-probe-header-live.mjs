import {chromium} from 'playwright-core';
const browser = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
async function probe(url,width,height,shot){
  const context=await browser.newContext({viewport:{width:Number(width),height:Number(height)}});
  const page=await context.newPage();
  const errs=[]; page.on('pageerror',e=>errs.push(String(e).slice(0,150)));
  await page.goto(url,{waitUntil:'load',timeout:45000});
  await page.waitForTimeout(4000);
  const info=await page.evaluate(()=>{
    const h=document.querySelector('header.studio-header');
    const rect=(el)=>el?{w:Math.round(el.getBoundingClientRect().width),h:Math.round(el.getBoundingClientRect().height),vis:getComputedStyle(el).display!=='none'}:null;
    const row=h?.querySelector('.header-end');
    return {headerH:rect(h)?.h,
      controls:row?[...row.children].filter(el=>getComputedStyle(el).display!=='none').map(el=>({cls:(el.className||'').toString().split(' ')[0],...rect(el)})):[],
      menu:rect(h?.querySelector('.studio-directory-control')),
      bar:rect(document.querySelector('.mobile-bar')),
      barItems:document.querySelector('.mobile-bar')?[...document.querySelector('.mobile-bar').children].map(el=>rect(el)):[],
      overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth};
  });
  console.log(width+' '+url+' '+JSON.stringify(info)+' errors:'+(errs.join('|')||'none'));
  await page.screenshot({path:shot,clip:{x:0,y:0,width:Number(width),height:Number(height)}});
  await context.close();
}
await probe('https://pdf-studio.in/','390',844,'/downloads/live-header-home-390.png');
await probe('https://pdf-studio.in/tools/image-to-text','390',844,'/downloads/live-header-tool-390.png');
await probe('https://pdf-studio.in/','1232',900,'/downloads/live-header-home-1232.png');
await browser.close();
