import assert from 'node:assert/strict';
import {build} from 'vite';
import {createCanvas,loadImage,ImageData} from '@napi-rs/canvas';
await build({configFile:false,logLevel:'error',build:{ssr:'lib/image-lab.ts',outDir:'.image-lab-check',emptyOutDir:true,rollupOptions:{output:{entryFileNames:'engine.mjs'}}}});
const lab=await import('../.image-lab-check/engine.mjs');
Object.assign(globalThis,{ImageData,document:{createElement(){const canvas=createCanvas(1,1);canvas.toBlob=(callback,type,quality)=>callback(new Blob([canvas.toBuffer(type,type==='image/jpeg'||type==='image/webp'?Math.round(quality*100):undefined)],{type}));return canvas;}}});
const source=createCanvas(400,240),ctx=source.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,400,240);ctx.fillStyle='#e04030';ctx.fillRect(100,60,200,120);
const file=new File([source.toBuffer('image/png')],'fixture.png',{type:'image/png'}),settings={...lab.defaultImageSettings,width:120,height:120,rect:{x:100,y:60,width:100,height:80},point:{x:0,y:0}};
const decode=async blob=>loadImage(Buffer.from(await blob.arrayBuffer()));
for(const slug of ['image-resizer','image-crop','image-rotate','image-blur','image-pixelate','image-grayscale','image-background-remover','jpg-to-png','png-to-jpg','image-to-webp','image-watermark','image-metadata-remover','signature-cleaner','image-id-card','image-adjustments','image-sharpen','image-compressor']){
 const outputs=await lab.imageOutputs(source,file,slug,{...settings,amount:slug==='image-grayscale'?100:30,angle:slug==='image-rotate'?90:0,format:slug==='image-compressor'?'jpeg':'png'});
 assert(outputs[0].blob.size>0,slug);const image=await decode(outputs[0].blob);
 if(slug==='image-crop')assert.deepEqual([image.width,image.height],[100,80]);
 if(slug==='image-resizer')assert.deepEqual([image.width,image.height],[120,120]);
 if(slug==='image-rotate')assert.deepEqual([image.width,image.height],[240,400]);
 if(slug==='image-background-remover'){const probe=createCanvas(400,240),p=probe.getContext('2d');p.drawImage(image,0,0);assert.equal(p.getImageData(0,0,1,1).data[3],0);assert.equal(p.getImageData(150,100,1,1).data[3],255);}
 if(slug==='image-grayscale'){const probe=createCanvas(400,240),p=probe.getContext('2d');p.drawImage(image,0,0);const pixel=p.getImageData(150,100,1,1).data;assert.equal(pixel[0],pixel[1]);assert.equal(pixel[1],pixel[2]);}
}
const portrait=await lab.imageOutputs(source,file,'passport-photo',settings);assert.deepEqual([portrait[0].width,portrait[0].height],[413,531]);
const icons=await lab.imageOutputs(source,file,'favicon-generator',settings);assert.equal(icons.length,10);const ico=new DataView(await icons.find(o=>o.name==='favicon.ico').blob.arrayBuffer());assert.equal(ico.getUint16(2,true),1);assert.equal(ico.getUint16(4,true),4);
const secret='Unicode secret: दुनिया 🌈',encrypted=await lab.encryptText(secret,'test password');assert.equal(await lab.decryptText(encrypted,'test password'),secret);await assert.rejects(()=>lab.decryptText(encrypted,'wrong'),/incorrect/);
const carrier=createCanvas(400,240),c=carrier.getContext('2d');c.drawImage(source,0,0);c.clearRect(0,0,50,240);const pixels=c.getImageData(0,0,400,240);lab.embedMessage(pixels,encrypted);c.putImageData(pixels,0,0);const encoded=await lab.encodeCanvas(carrier),decoded=await decode(encoded);c.clearRect(0,0,400,240);c.drawImage(decoded,0,0);assert.equal(await lab.decryptText(lab.extractMessage(c.getImageData(0,0,400,240)),'test password'),secret);assert.equal(c.getImageData(0,0,1,1).data[3],0);
assert.throws(()=>lab.makeCanvas(8192,8192),/24 megapixels/);assert.throws(()=>lab.makeCanvas(0,1));assert.throws(()=>lab.extractMessage(ctx.getImageData(0,0,400,240)),/No Studio Lab/);assert.throws(()=>lab.embedMessage(new ImageData(1,1),encrypted),/too large/);
assert.deepEqual(lab.clampRect({x:390,y:230,width:100,height:100},400,240),{x:390,y:230,width:10,height:10});
console.log('PASS: image formats, crop/resize/rotation dimensions, background transparency, grayscale pixels, passport dimensions, ICO directory, AES-GCM wrong-password rejection, PNG steganography roundtrip with transparent pixels, invalid selection and memory limits. SVG cleanup and interactive/batch layouts are separately verified in a real browser.');
// Manifest paths must still resolve after UI packaging, including batched sources.
const manifest=JSON.parse(await icons.find(o=>o.name==='site.webmanifest').blob.text());
for(const total of [1,2]){const packaged=lab.packageImageOutputs(icons,'favicon-generator',file,0,total),prefix=total===1?'':'01-fixture/';assert(manifest.icons.every(icon=>packaged.some(o=>o.name===prefix+icon.src)));assert(packaged.some(o=>o.name===prefix+'favicon.ico'));}
assert.equal(portrait.length,2);assert.deepEqual([portrait[1].width,portrait[1].height],[1800,1200]);
const untouched=lab.renderImage(source,'image-background-remover',{...settings,backgroundSelected:false});assert.equal(untouched.getContext('2d').getImageData(0,0,1,1).data[3],255);
const restored=lab.renderImage(source,'image-background-remover',{...settings,backgroundSelected:true,restoreStrokes:[{x:5,y:5,radius:4}]});assert.equal(restored.getContext('2d').getImageData(5,5,1,1).data[3],255);assert.equal(restored.getContext('2d').getImageData(0,0,1,1).data[3],0);
// Descriptive metadata is removed without changing encoded PNG/JPEG/WebP payloads.
const png=source.toBuffer('image/png'),textChunk=Buffer.alloc(21);textChunk.writeUInt32BE(9);textChunk.write('tEXt',4);textChunk.write('GPS\0place',8);
const taggedPNG=new File([png.subarray(0,33),textChunk,png.subarray(33)],'gps.png',{type:'image/png'});
const cleanPNG=await lab.imageOutputs(source,taggedPNG,'image-metadata-remover',{...settings,metadataMode:'preserve'});assert.deepEqual(Buffer.from(await cleanPNG[0].blob.arrayBuffer()),png);
const jpg=source.toBuffer('image/jpeg',90),comment=Buffer.from([255,254,0,5,71,80,83]),taggedJPG=new File([jpg.subarray(0,2),comment,jpg.subarray(2)],'gps.jpg',{type:'image/jpeg'});
const cleanJPG=await lab.imageOutputs(source,taggedJPG,'image-metadata-remover',{...settings,metadataMode:'preserve'});assert.deepEqual(Buffer.from(await cleanJPG[0].blob.arrayBuffer()),jpg);
const webp=source.toBuffer('image/webp',90),xmp=Buffer.alloc(12);xmp.write('XMP ');xmp.writeUInt32LE(3,4);xmp.write('GPS',8);const taggedWebP=Buffer.concat([webp,xmp]);taggedWebP.writeUInt32LE(taggedWebP.length-8,4);
const cleanWebP=await lab.imageOutputs(source,new File([taggedWebP],'gps.webp',{type:'image/webp'}),'image-metadata-remover',{...settings,metadataMode:'preserve'});assert.deepEqual(Buffer.from(await cleanWebP[0].blob.arrayBuffer()),webp);
const exif=Buffer.from([69,120,105,102,0,0,73,73,42,0,8,0,0,0,1,0,18,1,3,0,1,0,0,0,6,0,0,0,0,0,0,0]),app1=Buffer.alloc(exif.length+4);app1[0]=255;app1[1]=225;app1.writeUInt16BE(exif.length+2,2);exif.copy(app1,4);
await assert.rejects(()=>lab.imageOutputs(source,new File([jpg.subarray(0,2),app1,jpg.subarray(2)],'rotated.jpg',{type:'image/jpeg'}),'image-metadata-remover',{...settings,metadataMode:'preserve'}),/EXIF rotation/);
console.log('PASS: single/batch favicon manifest filenames, passport crop plus print sheet, explicit background sampling, pixel restoration, metadata payload preservation for PNG/JPEG/WebP, and EXIF orientation rejection.');

 // Batch 3: verify new effects at decoded-pixel level, not just nonempty output.
const pixel=(r,g,b,a=255)=>new ImageData(new Uint8ClampedArray([r,g,b,a]),1,1);
const effect=(slug,r,g,b,a,amount,tint)=>Array.from(lab.applyPhotoEffect(pixel(r,g,b,a),slug,amount,tint).data);
assert.deepEqual(effect('image-invert',255,0,0,111,100),[0,255,255,111]);
assert.deepEqual(effect('image-invert',12,34,56,111,0),[12,34,56,111]);
assert.deepEqual(effect('image-threshold',60,60,60,123,128),[0,0,0,123]);
assert.deepEqual(effect('image-threshold',200,200,200,123,128),[255,255,255,123]);
assert.deepEqual(effect('image-posterize',70,160,230,99,4),[85,170,255,99]);
assert.deepEqual(effect('image-gamma',64,64,64,222,200),[128,128,128,222]);
assert.deepEqual(effect('image-gamma',64,128,200,222,100),[64,128,200,222]);
assert.deepEqual(effect('image-sepia',100,100,100,122,100),[135,120,94,122]);
assert.deepEqual(effect('image-tint',0,0,0,77,50,'#ff0000'),[128,0,0,77]);
assert.throws(()=>effect('image-tint',0,0,0,77,50,'invalid'),/tint color/);
const flat=new ImageData(new Uint8ClampedArray(3*3*4).fill(255),3,3);
lab.applyPhotoEffect(flat,'image-vignette',60);
assert.deepEqual(Array.from(flat.data.slice(0,4)),[102,102,102,255]);
assert.deepEqual(Array.from(flat.data.slice(16,20)),[255,255,255,255]);
const frame=await lab.imageOutputs(source,file,'image-border',{...settings,amount:12,background:'#123456'});
assert.deepEqual([frame[0].width,frame[0].height],[424,264]);
const framed=await decode(frame[0].blob),probe=createCanvas(424,264),p=probe.getContext('2d');
p.drawImage(framed,0,0);
assert.deepEqual(Array.from(p.getImageData(0,0,1,1).data),[18,52,86,255]);
assert.deepEqual(Array.from(p.getImageData(12,12,1,1).data),[255,255,255,255]);
const alphaSource=createCanvas(3,3);
const alphaFrame=lab.renderImage(alphaSource,'image-border',{...settings,amount:1,transparent:true,format:'png',background:'#ff0000'});
assert.deepEqual([alphaFrame.width,alphaFrame.height],[5,5]);
assert.equal(alphaFrame.getContext('2d').getImageData(2,2,1,1).data[3],0);
for(const [slug,amount] of [['image-invert',100],['image-threshold',128],['image-posterize',4],['image-sepia',100],['image-gamma',150],['image-vignette',60],['image-tint',30]]){
 const result=await lab.imageOutputs(source,file,slug,{...settings,amount,detail:'#6a4dff',format:'png'});
 const image=await decode(result[0].blob);assert.deepEqual([image.width,image.height],[400,240],slug);
}
console.log('PASS: 8 new photo tools, exact RGB results, alpha preservation, PNG decoding and border dimensions.');

const icon=createCanvas(7,5),iconCtx=icon.getContext('2d');
iconCtx.fillStyle='rgba(255,0,0,0.25)';iconCtx.fillRect(1,1,1,1);
iconCtx.fillStyle='#ff0000';iconCtx.fillRect(2,2,3,2);
const iconFile=new File([icon.toBuffer('image/png')],'transparent.png',{type:'image/png'});
const trim=(await lab.imageOutputs(icon,iconFile,'image-trim-transparent',{...settings,format:'jpeg'}))[0];
assert.equal(trim.blob.type,'image/png');
assert.deepEqual([trim.width,trim.height],[4,3]);
const inspectCanvas=createCanvas(15,15),pixelCtx=inspectCanvas.getContext('2d');
pixelCtx.drawImage(await decode(trim.blob),0,0);
assert.equal(pixelCtx.getImageData(0,0,1,1).data[3],63,'translucent edge is retained');
await assert.rejects(()=>lab.imageOutputs(createCanvas(3,3),iconFile,'image-trim-transparent',settings),/fully transparent/);
const flattened=lab.renderImage(icon,'image-solid-background',{...settings,background:'#0000ff'});
const fc=flattened.getContext('2d');
assert.deepEqual([...fc.getImageData(0,0,1,1).data],[0,0,255,255]);
assert.deepEqual([...fc.getImageData(2,2,1,1).data],[255,0,0,255]);
assert.equal(fc.getImageData(1,1,1,1).data[3],255);
const padded=lab.renderImage(icon,'image-pad-canvas',{...settings,width:11,height:7});
assert.deepEqual([padded.width,padded.height],[11,7]);
assert.equal(padded.getContext('2d').getImageData(4,3,1,1).data[0],255);
assert.throws(()=>lab.renderImage(icon,'image-pad-canvas',{...settings,width:6,height:7}),/at least as wide/);
assert.throws(()=>lab.renderImage(icon,'image-pad-canvas',{...settings,width:8192,height:8192}),/24 megapixels/);
const tiles=await lab.imageOutputs(icon,iconFile,'image-split-grid',{...settings,columns:3,gridRows:2});
assert.deepEqual(tiles.map(o=>[o.name,o.width,o.height]),[
 ['transparent-tile-1-1.png',2,2],['transparent-tile-1-2.png',2,2],['transparent-tile-1-3.png',3,2],
 ['transparent-tile-2-1.png',2,3],['transparent-tile-2-2.png',2,3],['transparent-tile-2-3.png',3,3],
]);
const composite=createCanvas(7,5),compositeCtx=composite.getContext('2d');
for(const [i,r] of lab.imageGrid(7,5,3,2).entries())compositeCtx.drawImage(await decode(tiles[i].blob),r.x,r.y);
assert.deepEqual([...compositeCtx.getImageData(0,0,7,5).data],[...iconCtx.getImageData(0,0,7,5).data]);
assert.throws(()=>lab.imageGrid(2,3,3,1),/one pixel/);
const aborted=AbortSignal.abort();
await assert.rejects(()=>lab.imageOutputs(icon,iconFile,'image-split-grid',{...settings,columns:3,gridRows:2},undefined,aborted),/abort/i);
console.log('PASS: transparent trim retains soft edges, solid fills, exact canvas sizing, grid reconstruction, bounds and cancellation.');
