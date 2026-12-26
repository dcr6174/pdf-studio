import {chromium} from 'playwright-core';
const file=process.env.FILE||'/tmp/rotated-scan.pdf';
const cols=process.env.COLS||'Auto';
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
const W=Number(process.env.W||1232);
const context=await browser.newContext({viewport:{width:W,height:W===390?844:1000}});
const page=await context.newPage();
const errs=[];page.on('pageerror',e=>errs.push(String(e).slice(0,150)));
await page.goto('http://localhost:5174/read',{waitUntil:'load',timeout:60000});
await page.waitForTimeout(6000);
await page.locator('input[type=file]').first().setInputFiles(file);
await page.waitForTimeout(7000);
await page.getByRole('button',{name:'More'}).click({force:true,timeout:15000}).catch(e=>console.log('MORE FAIL',e.message.slice(0,50)));
await page.waitForTimeout(800);
await page.getByRole('button',{name:/Recognize text/}).click({force:true,timeout:15000}).catch(e=>console.log('PANEL FAIL',e.message.slice(0,50)));
await page.waitForTimeout(1200);
if(cols!=='Auto'){await page.getByRole('button',{name:cols,exact:true}).click().catch(()=>{});await page.waitForTimeout(400);}
const t0=Date.now();
console.log('STEP panel open');
await page.getByRole('button',{name:/Recognize page 1/}).click({force:true,timeout:15000}).catch(e=>console.log('RECOGNIZE FAIL',e.message.slice(0,60)));
console.log('STEP recognize clicked');
// Wait for the panel to report a finished state or a text layer to appear.
for(let i=0;i<40;i++){
  await page.waitForTimeout(1500);
  const body=await page.locator('body').innerText();
  if(/Recognised|Recognized|Text added|OCR complete|Searchable/i.test(body))break;
}
console.log('ELAPSED',Math.round((Date.now()-t0)/1000)+'s');
const body=await page.locator('body').innerText();
const marks=['ROTATED SCAN LINE ONE','ROTATED SCAN LINE TWO','ALPHA','BRAVO','CHARLIE','DELTA','ECHO','FOXTROT'];
const order=marks.map(m=>[m,body.indexOf(m)]).filter(([,i])=>i>=0).sort((a,b)=>a[1]-b[1]).map(([m])=>m);
console.log('MARKERS',JSON.stringify(marks.map(m=>[m,body.includes(m)])));
console.log('ORDER',JSON.stringify(order));
// The recognised text may live in a text layer; dump its content.
const layer=await page.evaluate(()=>{
  const nodes=[...document.querySelectorAll('[class*=text-layer],[class*=ocr],[class*=search]')];
  return nodes.map(n=>(n.textContent||'').slice(0,300)).filter(Boolean).slice(0,4);
});
console.log('LAYERS',JSON.stringify(layer));
await page.screenshot({path:(process.env.SHOT||'/downloads/reader-ocr-result')+'.png'});
console.log('ERRORS',errs.join('|')||'none');
await browser.close();
