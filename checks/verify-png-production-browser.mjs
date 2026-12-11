import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {createCanvas,loadImage} from '@napi-rs/canvas';
import JSZip from 'jszip';
import {pngProductionGuides} from '../lib/png-production-guides.ts';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const origin=process.argv[2];
assert.match(origin||'',/^https?:\/\//);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
function pixelChecks(image,width,height,pixel){
 assert.deepEqual([image.width,image.height],[width,height]);
 const ctx=createCanvas(width,height).getContext('2d');
 ctx.drawImage(image,0,0);
 const data=ctx.getImageData(0,0,width,height).data;
 for(let i=0;i<data.length;i+=4)assert.deepEqual([...data.subarray(i,i+4)],pixel);
}
function parseDensity(bytes){
 for(let at=8;at<bytes.length;at+=12+bytes.readUInt32BE(at)){
  if(bytes.toString('ascii',at+4,at+8)==='pHYs')return [bytes.readUInt32BE(at+8),bytes.readUInt32BE(at+12),bytes[at+16]];
 }
 throw Error('pHYs missing');
}
try{
 for(const width of [1366,360]){
  const ctx=await browser.newContext({viewport:{width,height:836},hasTouch:width===360,isMobile:width===360,acceptDownloads:true});
  const page=await ctx.newPage(),violations=[],errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await ctx.route('**/*',route=>{
   const req=route.request(),url=req.url();
   if(url.startsWith('blob:')||url.startsWith('data:'))return route.continue();
   if(url.startsWith(origin+'/')&&['GET','HEAD'].includes(req.method())&&!url.includes('PrivatePngFixture'))return route.continue();
   const u=new URL(url);
   if(u.origin!=='https://pagead2.googlesyndication.com'||u.pathname!=='/pagead/js/adsbygoogle.js'||!/^\?client=ca-pub-\d+$/.test(u.search)||req.method()!=='GET')violations.push(req.method()+' '+url);
   return route.abort();
  });
  for(let i=0;i<pngProductionGuides.length;i++){
   const g=pngProductionGuides[i],path='/utilities/'+g.tool,guide='/utilities/guides/'+g.slug;
   const sibling=pngProductionGuides[i%2===1?i-1:i+1];
   assert.equal((await page.goto(origin+guide)).status(),200);
   assert.equal(await page.locator('a[download][href="'+g.sampleAsset+'"]').count(),1);
   if(g.sampleAsset2)assert.equal(await page.locator('a[download][href="'+g.sampleAsset2+'"]').count(),1);
   assert.equal(await page.locator('article a[href="/utilities/guides/'+sibling.slug+'"]').count(),1);
   assert.equal(await page.locator('article a[href="'+path+'"]').count(),1);
   assert.equal((await page.goto(origin+path)).status(),200);
   assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),'https://pdf-studio.in'+path);
   await page.locator('main a[href="'+guide+'"]').first().waitFor();
   const button=page.getByRole('button',{name:i<2?'Set print resolution':i<4?'Check transparent margins':'Extract frames'});
   const sample=await readFile('public'+g.sampleAsset);
   const file={name:'PrivatePngFixture.png',mimeType:'image/png',buffer:sample};
   const output=page.getByLabel('Result',{exact:true});
   if(i<4){
    if(i===0){
     const input=page.locator('.everyday-editor input[type=file]');
     await input.setInputFiles({...file,buffer:Buffer.from('not png')});
     await button.click();
     await page.getByRole('alert').getByText(/valid PNG signature/).waitFor();
    }
    await page.locator('.everyday-editor input[type=file]').setInputFiles(file);
   }else{
    const png=page.getByLabel('Atlas PNG',{exact:true}),json=page.getByLabel('Atlas frame JSON',{exact:true});
    await png.setInputFiles(file);assert.ok(await button.isDisabled());
    const text=(await readFile('public'+g.sampleAsset2)).toString();
    const manifest={name:'PrivatePngFixture.json',mimeType:'application/json',buffer:Buffer.from(text)};
    if(i===5){
     await json.setInputFiles({...manifest,buffer:Buffer.from(text.replace('"rotated": false','"rotated": true'))});
     await button.click();await page.getByRole('alert').getByText(/Rotated or trimmed/).waitFor();
    }
    await json.setInputFiles(manifest);
   }
   if(i<2)await page.getByLabel('Print resolution (PPI)',{exact:true}).fill(i===0?'300':'150');
   if(i===3)await page.getByLabel('Minimum margin (pixels)',{exact:true}).fill('2');
   await button.click();
   await page.getByRole('status').getByText('Result ready.').waitFor();
   const resultLabel=i<2?'Download PNG':i<4?'Download JSON report':'Download frame ZIP';
   const download=page.waitForEvent('download');await page.getByRole('button',{name:resultLabel}).click();
   const f=await download,bytes=await readFile(await f.path());
   if(i<2){
    const ppm=i===0?11811:5906;
    assert.deepEqual(parseDensity(bytes),[ppm,ppm,1]);
    const expected=await loadImage(sample),actual=await loadImage(bytes);
    const before=createCanvas(expected.width,expected.height).getContext('2d'),after=createCanvas(actual.width,actual.height).getContext('2d');
    assert.deepEqual([actual.width,actual.height],[expected.width,expected.height]);
    before.drawImage(expected,0,0);after.drawImage(actual,0,0);
    assert.deepEqual(after.getImageData(0,0,actual.width,actual.height).data,before.getImageData(0,0,expected.width,expected.height).data);
   }else if(i<4){
    const report=JSON.parse(bytes);
    assert.deepEqual(report.margins,i===2?{left:2,top:3,right:4,bottom:2}:{left:0,top:2,right:4,bottom:2});
    assert.deepEqual(report.belowMinimum,i===2?['left','bottom']:['left']);
    if(i===3){
     await page.getByLabel('Minimum alpha counted as content (1–255)',{exact:true}).fill('128');
     assert.ok(await page.getByRole('button',{name:'Download report',exact:true}).isDisabled());
     await button.click();await page.getByRole('status').getByText('Result ready.').waitFor();
     assert.deepEqual(JSON.parse(await output.inputValue()).margins,{left:4,top:2,right:4,bottom:2});
    }
   }else{
    const zip=await JSZip.loadAsync(bytes,{checkCRC32:true}), names=i===4?['01-badge.png','02-gutter.png']:['01-blue.png','02-shadow.png'];
    assert.deepEqual(Object.keys(zip.files),names);
    const decoded=await Promise.all(names.map(async n=>loadImage(await zip.file(n).async('nodebuffer'))));
    if(i===4){
     pixelChecks(decoded[0],10,7,[255,0,0,255]);
     pixelChecks(decoded[1],2,3,[0,0,0,0]);
    }else{
     pixelChecks(decoded[0],10,8,[0,0,255,255]);
     pixelChecks(decoded[1],2,2,[0,0,255,32]);
    }
   }
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),guide);
   await page.getByRole('button',{name:'Clear',exact:true}).click();
   assert.ok(await button.isDisabled());assert.equal(await output.inputValue(),'');
  }
  assert.deepEqual(violations,[]);assert.deepEqual(errors,[]);
  await ctx.close();console.log('PASS: six PNG/atlas worked examples, real downloads and browser privacy at '+width+'px.');
 }
}finally{await browser.close();}
