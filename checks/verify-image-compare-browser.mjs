import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
const external=process.env.PLAYWRIGHT_MODULE;
const {chromium}=await import(external?pathToFileURL(join(external,'index.mjs')).href:'playwright');
const base=(process.argv[2]??'http://127.0.0.1:4512').replace(/\/$/,'')+'/utilities/image-compare';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const width of [1366,360]){
  const ctx=await browser.newContext({viewport:{width,height:900},isMobile:width===360,hasTouch:width===360});
  const page=await ctx.newPage(),requests=[],errors=[];
  page.on('request',req=>requests.push(req));page.on('pageerror',err=>errors.push(err.message));
  assert.equal((await page.goto(base,{waitUntil:'networkidle'})).status(),200);
  const initial=requests.length;
  const labels=[
   {button:'dashboard button',guide:'verify-a-screenshot-button-change',summary:'540 of 16,000 pixels changed (3.38%).',png:[160,100,110,68],before:[60,42,170,255],after:[24,105,66,255]},
   {button:'transparent icon',guide:'spot-missing-pixels-on-a-transparent-icon',summary:'384 of 16,384 pixels changed (2.34%).',png:[128,128,84,50],before:[251,159,12,255],after:[0,0,0,0]},
  ];
  for(const sample of labels){
   await page.getByRole('button',{name:'Try '+sample.button+' example'}).click();
   const slider=page.getByRole('slider',{name:'Reveal before image'});
   await slider.waitFor();
   const preview=page.getByRole('img',{name:'Before and after image comparison'});
   const pixel=()=>preview.evaluate((canvas,[x,y])=>[...canvas.getContext('2d').getImageData(x,y,1,1).data],sample.png.slice(2));
   await slider.focus();await slider.press('End');
   await page.waitForFunction(()=>document.querySelector('.ic-slider input')?.value==='100');
   assert.deepEqual(await pixel(),sample.before);
   await slider.press('Home');
   await page.waitForFunction(()=>document.querySelector('.ic-slider input')?.value==='0');
   assert.deepEqual(await pixel(),sample.after);
   await page.getByRole('button',{name:'Make pixel map'}).click();
   assert.equal(await page.locator('.ic-result [role=status]').textContent(),sample.summary);
   const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Download difference PNG'}).click()]);
   assert.equal(download.suggestedFilename(),'pdf-studio-image-difference.png');
   const png=readFileSync(await download.path());
   assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
   assert.equal(png.readUInt32BE(16),sample.png[0]);
   assert.equal(png.readUInt32BE(20),sample.png[1]);
   const colors=await page.evaluate(async ([encoded,x,y])=>{
    const image=new Image();image.src='data:image/png;base64,'+encoded;await image.decode();
    const c=document.createElement('canvas');c.width=image.naturalWidth;c.height=image.naturalHeight;
    const xctx=c.getContext('2d');xctx.drawImage(image,0,0);
    return [[...xctx.getImageData(x,y,1,1).data],[...xctx.getImageData(0,0,1,1).data]];
   },[png.toString('base64'),...sample.png.slice(2)]);
   assert.deepEqual(colors,[[218,29,135,255],[0,0,0,0]]);
   const guide=await ctx.newPage();
   assert.equal((await guide.goto(base+'/guides/'+sample.guide)).status(),200);
   await guide.getByRole('link',{name:'Open Compare Images'}).waitFor();
   for(const role of ['before PNG','after PNG']){
    const href=await guide.getByRole('link',{name:role}).getAttribute('href');
    assert.equal((await guide.request.get(new URL(href,base).href)).status(),200);
   }
   await guide.close();
   await page.getByRole('button',{name:'Clear images'}).click();
  }
  const before=page.getByLabel('Before',{exact:true}),after=page.getByLabel('After',{exact:true});
  await before.setInputFiles({name:'spoof.png',mimeType:'image/png',buffer:Buffer.from('<svg/>')});
  assert.match(await page.getByRole('alert').textContent(),/still JPG or PNG/);
  const invalidSize=Buffer.from(readFileSync('public/samples/image-compare/icon-before.png'));
  invalidSize.writeUInt32BE(5000,16);
  await before.setInputFiles({name:'oversize.png',mimeType:'image/png',buffer:invalidSize});
  assert.match(await page.getByRole('alert').textContent(),/4096 px/);
  await before.setInputFiles('public/samples/image-compare/toolbar-before.png');
  await page.getByText('toolbar-before.png').waitFor();
  await after.setInputFiles('public/samples/image-compare/icon-after.png');
  await page.getByText('These sizes differ.',{exact:false}).waitFor();
  assert.equal(await page.getByRole('button',{name:'Make pixel map'}).count(),0);
  const jpeg=await page.evaluate(async ()=>{
   const c=document.createElement('canvas');c.width=32;c.height=24;
   const x=c.getContext('2d');x.fillStyle='purple';x.fillRect(0,0,32,24);
   return c.toDataURL('image/jpeg').split(',')[1];
  });
  await before.setInputFiles({name:'identical-before.jpg',mimeType:'image/jpeg',buffer:Buffer.from(jpeg,'base64')});
  await page.getByText('identical-before.jpg').waitFor();
  await after.setInputFiles({name:'identical-after.jpg',mimeType:'image/jpeg',buffer:Buffer.from(jpeg,'base64')});
  await page.getByText('identical-after.jpg').waitFor();
  await page.getByRole('button',{name:'Make pixel map'}).click();
  assert.equal(await page.locator('.ic-result [role=status]').textContent(),'0 of 768 pixels changed (0.00%).');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.ok(!requests.slice(initial).some(r=>r.method()!=='GET'||r.url().includes('spoof.png')||r.url().includes('oversize.png')));
  assert.deepEqual(errors,[]);
  await ctx.close();
 }
 console.log('PASS desktop/360px, both guides and downloads, exact mask count and colors, keyboard slider, mismatched sizes, malformed and oversized input, no writes');
}finally{await browser.close();}
