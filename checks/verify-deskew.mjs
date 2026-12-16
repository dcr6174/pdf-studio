import assert from 'node:assert/strict';
import {writeFile,mkdir} from 'node:fs/promises';
import {build} from 'vite';
import {createCanvas} from '@napi-rs/canvas';
import {PDFDocument,degrees} from 'pdf-lib';

await build({configFile:false,publicDir:false,logLevel:'error',build:{ssr:'lib/deskew-pdf.ts',outDir:'.deskew-check',emptyOutDir:true,rollupOptions:{output:{entryFileNames:'run.mjs'}}}});
const {straightenPDF}=await import('../.deskew-check/run.mjs');
const {detectSkew,deskewMatrix}=await import('../lib/deskew.ts');
function sample(a,blank=false){
  const canvas=createCanvas(720,980);
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#faf9f3';
  ctx.fillRect(0,0,720,980);
  if(blank)return canvas;
  ctx.translate(360,490);ctx.rotate(a*Math.PI/180);
  ctx.fillStyle='#182338';ctx.font='bold 27px sans-serif';
  ctx.fillText('REPORT    /    FIELD NOTES',-268,-342);
  ctx.font='17px sans-serif';
  for(let y=-280;y<325;y+=31){
    ctx.fillText('The original scan includes text, numbers 12345 and punctuation.',-268,y);
  }
  return canvas;
}
for(const angle of [-10.2,-5,-2.35,-.6,0,.4,1.75,3,6.4,10]){
  const reading=detectSkew(sample(angle).getContext('2d').getImageData(0,0,720,980));
  assert.ok(Math.abs(reading.angle+angle)<.16,JSON.stringify({angle,reading}));
  const [a,b,c,d,e,f]=deskewMatrix({x:13,y:37,width:720,height:980},angle);
  for(const x of [13,733])for(const y of [37,1017]){
    const px=a*x+c*y+e,py=b*x+d*y+f;
    assert.ok(px>=12.999&&px<=733.001&&py>=36.999&&py<=1017.001);
  }
}
assert.equal(detectSkew(sample(0,true).getContext('2d').getImageData(0,0,720,980)).state,'uncertain');
const pdf=await PDFDocument.create();
for(const angle of [3.5,-2,0]){
  const page=pdf.addPage([756,1030]);
  page.setCropBox(18,25,720,980);
  const image=await pdf.embedJpg(sample(angle,angle===0).toBuffer('image/jpeg',92));
  page.drawImage(image,{x:18,y:25,width:720,height:980});
  if(angle===3.5)page.drawText('Searchable original',{x:104,y:120,size:12,rotate:degrees(-angle)});
}
pdf.addPage([320,410]).setRotation(degrees(90));
const file=new File([new Uint8Array(await pdf.save())],'scan.pdf',{type:'application/pdf'});
const out=await straightenPDF(file,[-3.5,2,0,0],new AbortController().signal);
const result=await PDFDocument.load(await out.arrayBuffer());
assert.equal(result.getPageCount(),4);
assert.deepEqual(result.getPage(0).getCropBox(),pdf.getPage(0).getCropBox());
assert.equal(result.getPage(3).getRotation().angle,90);
assert.ok(Math.abs(out.size-file.size)<3500,'no image re-encoding');
await assert.rejects(()=>straightenPDF(file,[99,0,0,0],new AbortController().signal),/angle/);
await assert.rejects(()=>straightenPDF(file,[1],new AbortController().signal),/selection/);
const controller=new AbortController();controller.abort();
await assert.rejects(()=>straightenPDF(file,[1,2,0,0],controller.signal),{name:'AbortError'});
await mkdir('.deskew-check',{recursive:true});
await writeFile('.deskew-check/scan.pdf',new Uint8Array(await file.arrayBuffer()));
await writeFile('.deskew-check/output.pdf',new Uint8Array(await out.arrayBuffer()));
console.log('PASS positive and negative angles, blank pages, crop geometry, page order, rotation, stream preservation, invalid settings and cancellation.');
