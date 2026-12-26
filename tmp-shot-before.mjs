import {chromium} from 'playwright-core';
const browser = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
async function shot(url, width, height, path, clip){ width=Number(width); height=Number(height);
  const context = await browser.newContext({viewport:{width,height}});
  const page = await context.newPage();
  await page.goto(url,{waitUntil:'load',timeout:45000});
  await page.waitForTimeout(2500);
  const info = await page.evaluate(()=>{
    const h=document.querySelector('header.studio-header');
    const row=h?.querySelector('.header-end');
    const kids=row?[...row.children].map(el=>({cls:el.className||el.tagName, w:Math.round(el.getBoundingClientRect().width), vis:getComputedStyle(el).display!=='none'})).filter(k=>k.vis):[];
    return {header: h?Math.round(h.getBoundingClientRect().height):0, headerWidth: h?Math.round(h.getBoundingClientRect().width):0, rowWidth: row?Math.round(row.getBoundingClientRect().width):0, controls:kids, overflow: document.documentElement.scrollWidth-document.documentElement.clientWidth, navHeight: h?.querySelector('nav')?Math.round(h.querySelector('nav').getBoundingClientRect().height):0};
  });
  console.log(width+' '+url, JSON.stringify(info));
  await page.screenshot({path, clip: clip||undefined});
  await context.close();
}
await shot('https://pdf-studio.in/','390',844,'/downloads/before-home-390.png',{x:0,y:0,width:390,height:200});
await shot('https://pdf-studio.in/tools/image-to-text','390',844,'/downloads/before-tool-390.png',{x:0,y:0,width:390,height:200});
await shot('https://pdf-studio.in/','1232',900,'/downloads/before-home-1232.png',{x:0,y:0,width:1232,height:110});
await browser.close();
