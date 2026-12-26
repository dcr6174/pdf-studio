import {chromium} from 'playwright-core';
const browser = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
const errs=[];
async function run(width, height, shot, full=false){
  const context = await browser.newContext({viewport:{width,height}});
  const page = await context.newPage();
  page.on('pageerror',e=>errs.push(width+' pageerror: '+String(e).slice(0,200)));
  page.on('console',m=>{if(m.type()==='error')errs.push(width+' console: '+m.text().slice(0,160));});
  await page.goto('https://pdf-studio.in/tools/image-to-text',{waitUntil:'load',timeout:45000});
  await page.waitForSelector('input[type=file]',{state:'attached',timeout:30000});
  await page.locator('input[type=file]').setInputFiles('/tmp/it-fixture.png');
  await page.waitForSelector('.it-preview',{timeout:30000});
  const t0=Date.now();
  await page.getByRole('button',{name:'Read the text'}).click();
  await page.waitForSelector('.it-text',{timeout:90000});
  const text=await page.locator('.it-text').inputValue();
  console.log(width+' TEXT:', JSON.stringify(text), 'in', Math.round((Date.now()-t0)/1000)+'s');
  console.log(width+' COUNT:', await page.locator('.it-count').innerText());
  const dl=page.waitForEvent('download',{timeout:15000}).catch(()=>null);
  await page.getByRole('button',{name:/Download/}).click();
  const d=await dl; console.log(width+' DOWNLOAD:', d?d.suggestedFilename():'none');
  console.log(width+' overflow:', await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth));
  await page.screenshot({path:shot, fullPage:full});
  await context.close();
}
await run(1232,1000,'/downloads/live-it-1232.png');
await run(390,844,'/downloads/live-it-390.png',true);
console.log('errors:', errs.length?errs.join(' | '):'none');
await browser.close();
