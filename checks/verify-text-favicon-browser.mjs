import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';

const external=process.env.PLAYWRIGHT_MODULE;
const {chromium}=await import(external?pathToFileURL(join(external,'index.mjs')).href:'playwright');
const base=(process.argv[2]??'http://127.0.0.1:4512').replace(/\/$/,'')+'/utilities/text-favicon';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
const sizes=[16,32,48,256];
function assertPng(png,size){
 assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 assert.equal(png.readUInt32BE(16),size);
 assert.equal(png.readUInt32BE(20),size);
}
try{
 for(const width of [1366,360]){
  const context=await browser.newContext({viewport:{width,height:900},isMobile:width===360,hasTouch:width===360});
  const page=await context.newPage();
  const requests=[],errors=[];
  page.on('request',req=>requests.push(req));
  page.on('pageerror',err=>errors.push(err));
  assert.equal((await page.goto(base,{waitUntil:'networkidle'})).status(),200);
  await page.getByRole('heading',{name:'Design your icon'}).waitFor();
  const initialRequestCount=requests.length;
  for(const example of [
   {glyph:'QA',background:[23,53,84,255],corner:[23,53,84,255],guide:'give-an-internal-dashboard-a-tab-icon',heading:'Give an internal dashboard a two-letter tab icon'},
   {glyph:'⭐',background:[75,32,111,255],corner:[0,0,0,0],guide:'brand-a-weekend-event-with-an-emoji',heading:'Make a rounded emoji favicon for a weekend event'},
  ]){
   await page.getByRole('button',{name:'Try '+example.glyph+' example',exact:true}).click();
   const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Download 32 px PNG'}).click()]);
   assert.equal(download.suggestedFilename(),'pdf-studio-favicon-32.png');
   const png=readFileSync(await download.path());
   assertPng(png,32);
   const result=await page.evaluate(async encoded=>{
    const img=new Image();
    img.src='data:image/png;base64,'+encoded;
    await img.decode();
    const c=document.createElement('canvas'); c.width=c.height=32;
    const x=c.getContext('2d'); x.drawImage(img,0,0);
    const pixel=(left,top)=>[...x.getImageData(left,top,1,1).data];
    const centerColors=new Set(new Uint32Array(x.getImageData(7,7,18,18).data.buffer)).size;
    return {corner:pixel(0,0),background:pixel(16,3),centerColors};
   },png.toString('base64'));
   assert.deepEqual(result.corner,example.corner);
   assert.deepEqual(result.background,example.background);
   assert.ok(result.centerColors>2,'Expected glyph pixels as distinct colors from tile');
   const [icoDownload]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Download ICO'}).click()]);
   assert.equal(icoDownload.suggestedFilename(),'pdf-studio-favicon.ico');
   const ico=readFileSync(await icoDownload.path());
   assert.equal(ico.readUInt16LE(0),0);
   assert.equal(ico.readUInt16LE(2),1);
   assert.equal(ico.readUInt16LE(4),4);
   let next=70;
   sizes.forEach((size,i)=>{
    const offset=6+i*16,bytes=ico.readUInt32LE(offset+8),position=ico.readUInt32LE(offset+12);
    assert.equal(ico[offset]||256,size);
    assert.equal(ico[offset+1]||256,size);
    assert.equal(position,next);
    assert.ok(bytes>60);
    const embedded=ico.subarray(position,position+bytes);
    assertPng(embedded,size);
    if(size===32)assert.deepEqual(embedded,png);
    next+=bytes;
   });
   assert.equal(next,ico.length);
   const guide=await context.newPage();
   const guideLink=page.getByRole('link',{name:example.heading,exact:true});
   const href=await guideLink.getAttribute('href');
   assert.equal(href, new URL(base).pathname+'/guides/'+example.guide);
   assert.equal((await guide.goto(base+'/guides/'+example.guide)).status(),200);
   await guide.getByRole('heading',{name:example.heading,exact:true}).waitFor();
   assert.equal(await guide.getByRole('link',{name:'Open Letter & Emoji Favicon'}).getAttribute('href'),new URL(base).pathname);
   await guide.close();
  }
  const input=page.getByRole('textbox',{name:'Initials or emoji'});
  for(const text of ['', 'ABC', '<script>', 'A\u202e']){
   await input.fill(text);
   assert.equal(await page.getByRole('button',{name:'Download ICO'}).isDisabled(),true);
   assert.match(await page.getByRole('status').textContent(),/one or two/);
  }
  await input.fill('👩‍💻');
  assert.equal(await page.getByRole('button',{name:'Download ICO'}).isEnabled(),true);
  const overflow=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,width:innerWidth,edges:[...document.querySelectorAll("*")].map(el=>[el.tagName,el.className,el.getBoundingClientRect().right,el.scrollWidth,el.clientWidth]).filter(x=>x[2]>document.documentElement.clientWidth||x[3]>x[4]+4).slice(0,10)}));
  assert.ok(overflow.scroll<=overflow.width,JSON.stringify(overflow));
  assert.ok(!requests.slice(initialRequestCount).some(req=>req.method()!=='GET'||req.url().includes(encodeURIComponent('👩‍💻'))));
  assert.deepEqual(errors,[]);
  await context.close();
 }
 console.log('PASS desktop/360px, two guide flows, actual PNG/ICO bytes, bounded inputs, and no submitted text or writes');
}finally{await browser.close();}
