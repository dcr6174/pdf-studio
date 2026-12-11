import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {createCanvas,loadImage} from '@napi-rs/canvas';
import {imageProofGuides} from '../lib/image-proof-info.ts';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const origin=process.argv[2];
assert.match(origin||'',/^https?:\/\//);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
function outputText(columns,rows,pattern){assert.equal(pattern.every(s=>s.length===columns),true);return Array.from({length:rows},(_,i)=>pattern[pattern.length===1?0:i===0||i===rows-1?0:1]).join('\n')+'\n';}
try{
 for(const width of [1366,360]){
  const ctx=await browser.newContext({viewport:{width,height:836},hasTouch:width===360,isMobile:width===360,acceptDownloads:true});
  const page=await ctx.newPage(),violations=[],errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await ctx.route('**/*',route=>{
   const req=route.request(),url=req.url();
   if(url.startsWith('blob:')||url.startsWith('data:'))return route.continue();
   if(url.startsWith(origin+'/')&&['GET','HEAD'].includes(req.method())&&!url.includes('PrivateImageProofFixture'))return route.continue();
   const u=new URL(url);
   if(u.origin!=='https://pagead2.googlesyndication.com'||u.pathname!=='/pagead/js/adsbygoogle.js'||!/^\?client=ca-pub-\d+$/.test(u.search)||req.method()!=='GET')violations.push(req.method()+' '+url);
   return route.abort();
  });
  for(let i=0;i<imageProofGuides.length;i++){
   const g=imageProofGuides[i],path='/utilities/'+g.tool;
   const mode=i<2?'vision':'ascii',resultLabel=i<2?'Download proof PNG':'Download text art';
   const sibling=imageProofGuides[i%2===1?i-1:i+1];
   assert.equal((await page.goto(origin+'/utilities/guides/'+g.slug)).status(),200);
   assert.equal(await page.locator('a[download][href="'+g.sampleAsset+'"]').count(),1);
   assert.equal(await page.locator('article a[href="/utilities/guides/'+sibling.slug+'"]').count(),1);
   await page.locator('article a[href="'+path+'"]').click();await page.waitForURL(origin+path);
   assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),'https://pdf-studio.in'+path);
   const form=page.locator('.ip-panel').first(),input=form.locator('input[type=file]');
   await page.waitForFunction(()=>!document.querySelector('.ip-panel input[type=file]')?.disabled);
   await input.setInputFiles({name:'invalid.png',mimeType:'image/png',buffer:Buffer.from('not image')});
   await form.getByRole('alert').getByText(/still JPG or PNG/).waitFor();
   if(i%2===0)await form.getByRole('button',{name:i===0?'Try status tiles':'Try bordered badge'}).click();
   else await input.setInputFiles({name:'PrivateImageProofFixture.png',mimeType:'image/png',buffer:await readFile('public'+g.sampleAsset)});
   await form.getByRole('status').getByText(/Image ready/).waitFor();
   if(mode==='vision')await form.getByLabel('Vision model').selectOption(i===0?'deuteranopia':'tritanopia');
   else{
    await form.getByLabel('Columns').selectOption(i===2?'24':'48');
    await form.getByLabel('Character style').selectOption(i===2?'light':'dark');
   }
   await form.getByRole('button',{name:mode==='vision'?'Make preview':'Make text art'}).click();
   await form.getByRole('status').getByText(mode==='vision'?'Preview ready.':'Text art ready.').waitFor();
   const download=page.waitForEvent('download');await form.getByRole('button',{name:resultLabel}).click();
   const f=await download,bytes=await readFile(await f.path());
   if(mode==='vision'){
    const bitmap=await loadImage(bytes);assert.deepEqual([bitmap.width,bitmap.height],[48,24]);
    const canvas=createCanvas(48,24),cc=canvas.getContext('2d');cc.drawImage(bitmap,0,0);
    const px=(x,y)=>[...cc.getImageData(x,y,1,1).data];
    if(i===0){assert.deepEqual(px(0,0),[163,144,0,255]);assert.deepEqual(px(47,23),[239,214,58,255]);}
    else {assert.deepEqual(px(0,0),[0,107,150,255]);assert.deepEqual(px(47,23),[255,238,217,255]);assert.deepEqual(px(24,11),[0,0,0,0]);}
    await form.getByLabel('Vision model').selectOption('protanopia');
   }else{
    const expected=i===2?outputText(24,6,['@'.repeat(24),'@'.repeat(6)+' '.repeat(12)+'@'.repeat(6)]):outputText(48,12,[' '.repeat(12)+'@'.repeat(24)+' '.repeat(12)]);
    assert.equal(bytes.toString('utf8'),expected);
    await form.getByLabel('Columns').selectOption('96');
   }
   assert.equal(await form.getByRole('button',{name:resultLabel}).isDisabled(),true);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,g.slug);
   await form.getByRole('button',{name:'Clear image'}).click();
   assert.equal(await form.getByRole('button',{name:resultLabel}).isDisabled(),true);
  }
  assert.deepEqual(violations,[]);assert.deepEqual(errors,[]);
  await ctx.close();console.log('PASS: four real image proofs, independent PNG decoding, exact TXT, stale/error recovery and no uploads at '+width+'px.');
 }
}finally{await browser.close();}
