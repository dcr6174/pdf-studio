import assert from 'node:assert/strict';
import fs from 'node:fs';
import {existsSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
const external=process.env.PLAYWRIGHT_MODULE;
const playwrightModule=external?(existsSync(join(external,'index.mjs'))?join(external,'index.mjs'):external):null;
const {chromium}=await import(playwrightModule?pathToFileURL(playwrightModule).href:'playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
 try {
 const root=(process.argv[2] || 'http://127.0.0.1:4512').replace(/\/$/,'')+'/utilities/markdown-to-png';
 const ctx=await b.newContext({viewport:{width:360,height:800}});const p=await ctx.newPage();
 const requests=[]; p.on('request',r=>requests.push(r.url()));p.on('pageerror', console.error);
 const response=await p.goto(root,{waitUntil:'networkidle'});assert.equal(response.status(),200);
 for(const [name,w,h,slug,corner] of [['release note',640,251,'share-a-release-update',[255,250,240]],['code snippet',960,260,'capture-a-code-snippet',[21,33,57]]]){
  await p.getByRole('button',{name:'Try '+name}).click();
  await p.getByRole('button',{name:'Make PNG'}).click();
  const img=p.getByRole('img',{name:'Rendered Markdown card'});
  await img.waitFor();
  assert.equal(await img.getAttribute('width'),String(w));
  assert.equal(await img.getAttribute('height'),String(h));
  const got=await img.evaluate(async i=>{await i.decode();const c=document.createElement('canvas');c.width=i.naturalWidth;c.height=i.naturalHeight;let x=c.getContext('2d');x.drawImage(i,0,0);return [[...x.getImageData(0,0,1,1).data],new Set(new Uint32Array(x.getImageData(0,0,c.width,c.height).data.buffer)).size];});
  assert.deepEqual(got[0],[...corner,255]);assert.ok(got[1]>20);
  const [d]=await Promise.all([p.waitForEvent('download'),p.getByRole('link',{name:'Download PNG'}).click()]);
  const data=fs.readFileSync(await d.path());assert.equal(d.suggestedFilename(),'pdf-studio-markdown-card.png');
  assert.equal(data.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(data.readUInt32BE(16),w);assert.equal(data.readUInt32BE(20),h);
  const guide=await p.context().newPage();assert.equal((await guide.goto(root+'/guides/'+slug)).status(),200);await guide.getByText(w+' × '+h,{exact:false}).waitFor();await guide.close();
 }
 for(const width of [320,360,1440]){
  await p.setViewportSize({width,height:800});
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }
 const md=p.getByRole('textbox',{name:'Markdown'}), make=p.getByRole('button',{name:'Make PNG'});
 for(const [source,msg] of [['','Enter Markdown'],['```js\nhi','Close the fenced'],['a'.repeat(12001),'12,000 characters'],[('sample\n').repeat(251),'250 lines'],[('sample\n').repeat(200),'4,000 pixels']]){
  await md.fill(source);await make.click();assert.match(await p.getByRole('alert').textContent(),new RegExp(msg));assert.equal(await p.getByRole('link',{name:'Download PNG'}).count(),0);
 }
 await md.fill('![remote](https://invalid.example/photo.png)\n<img src="https://invalid.example/raw.png">\n<script>alert(1)</script>');
 await make.click();await p.getByRole('link',{name:'Download PNG'}).waitFor();
 assert.ok(!requests.some(x=>x.includes('invalid.example')));
 await p.evaluate(()=>{HTMLCanvasElement.prototype.toBlob=function(fn){fn(null)}});
 await md.fill('# Memory check');await make.click();assert.match(await p.getByRole('alert').textContent(),/couldn’t save/);assert.equal(await p.getByRole('link',{name:'Download PNG'}).count(),0);
 await p.evaluate(()=>{HTMLCanvasElement.prototype.getContext=function(){return null}});
 await md.fill('# Context check');await make.click();assert.match(await p.getByRole('alert').textContent(),/couldn’t prepare/);
 console.log('PASS real route, 2 guide pages, PNG signatures/dimensions/theme/paint, 2 downloads, 320/360/1440 overflow, invalid and simulated memory cases, no remote requests');
 }finally{await b.close()}
})().catch(e=>{console.error(e); process.exit(1)});
