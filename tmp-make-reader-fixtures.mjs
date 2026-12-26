import {chromium} from 'playwright-core';
import {PDFDocument} from 'pdf-lib';
import {readFile,writeFile} from 'node:fs/promises';
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
const page=await (await browser.newContext({viewport:{width:1000,height:1400}})).newPage();

// 1. A genuine two-column page: two blocks of prose that must read left column first.
await page.setContent(`<body style="margin:0;font:14px/1.5 Georgia,serif;color:#111">
<div style="display:grid;grid-template-columns:1fr 1fr;gap:28px;padding:56px 48px">
 <div><h2 style="font:700 20px Georgia;margin:0 0 10px">Left column</h2>
  <p>ALPHA begins the left column. The quick brown fox jumps over the lazy dog while the printer warms up. Every line here belongs to the left side and must be read before anything on the right.</p>
  <p>BRAVO continues on the left. A second paragraph keeps the column honest, with enough words that a reader that sorts by vertical position alone will interleave the two sides.</p>
  <p>CHARLIE closes the left column. If a reader returns right-hand lines between these paragraphs, the reading order is wrong and this page will show it.</p></div>
 <div><h2 style="font:700 20px Georgia;margin:0 0 10px">Right column</h2>
  <p>DELTA begins the right column. Nothing here should appear until all three left paragraphs have been read in order.</p>
  <p>ECHO continues on the right. The same trap: a vertical sort puts these lines between the left ones.</p>
  <p>FOXTROT closes the right column and the page.</p></div>
</div></body>`);
const twoColumn=await page.pdf({format:'A4',printBackground:true});
await writeFile('/tmp/two-column.pdf',twoColumn);

// 2. A genuinely sideways scan: text rendered, then rotated a quarter turn, then placed in a portrait page.
await page.setViewportSize({width:900,height:300});
await page.setContent(`<body style="margin:0;background:#fff;font:600 30px/1.4 Arial;color:#111;padding:30px;width:900px">
<p>ROTATED SCAN LINE ONE</p><p>ROTATED SCAN LINE TWO</p><p>ROTATED SCAN LINE THREE</p></body>`);
const png=await page.screenshot({type:'png'});
const dataUrl='data:image/png;base64,'+png.toString('base64');
const rotatedBase64=await page.evaluate(async (src)=>{
  const image=new Image();image.src=src;await image.decode();
  const canvas=document.createElement('canvas');
  canvas.width=image.height;canvas.height=image.width;
  const context=canvas.getContext('2d');
  context.translate(canvas.width/2,canvas.height/2);
  context.rotate(Math.PI/2);
  context.drawImage(image,-image.width/2,-image.height/2);
  return canvas.toDataURL('image/png').split(',')[1];
},dataUrl);
const rotated=Buffer.from(rotatedBase64,'base64');
await writeFile('/tmp/rotated-scan.png',rotated);
const pdf=await PDFDocument.create();
const embedded=await pdf.embedPng(rotated);
const p=pdf.addPage([595,842]);
const scale=Math.min(500/embedded.width,700/embedded.height);
p.drawImage(embedded,{x:47,y:71,width:embedded.width*scale,height:embedded.height*scale});
await writeFile('/tmp/rotated-scan.pdf',await pdf.save());
await browser.close();
console.log('fixtures written');
