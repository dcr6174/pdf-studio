import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {extractJpegProfile,pgmToPng,pngFocusBand,readBinaryPgm} from '../lib/raster-b44.ts';
import {openBoundedRgbPng} from '../lib/raster-b38.ts';
import {rasterB44Sample as sample} from '../lib/raster-b44-samples.ts';
import {rasterB44Guides} from '../lib/raster-b44-guides.ts';

assert.equal(rasterB44Guides.length,6);
for(const {sampleAsset} of rasterB44Guides){
 const filename=sampleAsset.split('/').at(-1);
 assert.deepEqual(Buffer.from(await sample(filename).arrayBuffer()),await readFile(new URL('../public'+sampleAsset,import.meta.url)));
}
for(const [name,segments] of [['press-proof.jpg',1],['split-export.jpg',3]]){
 const r=await extractJpegProfile(sample(name));
 assert.match(r.summary,new RegExp('588 profile bytes from '+segments));
 assert.equal(r.filename,'pdf-studio-embedded-profile.icc');assert.equal(r.download.type,'application/vnd.iccprofile');
 assert.equal(createHash('sha256').update(Buffer.from(await r.download.arrayBuffer())).digest('hex'),'07f35fc6b30e0deb91075a3036d9430eb7a376a078d38b0484791b29014c8a33');
}
const malformed=Buffer.from(await sample('press-proof.jpg').arrayBuffer());
malformed[19]=2; // Declared segment count (sequence 1 remains).
await assert.rejects(()=>extractJpegProfile(new File([malformed],'missing.jpg')),/missing ICC profile segments/);
await assert.rejects(()=>extractJpegProfile(sample('alpha-focus.png')),/complete.*JPEG/);
await assert.rejects(()=>extractJpegProfile(new File([new Uint8Array(4*1024*1024+1)],'large.jpg')),/up to 4 MiB/);

for(const [name,gray] of [['scanner-step.pgm',123],['instrument-scale.pgm',127]]){
 const r=await pgmToPng(sample(name));const im=await openBoundedRgbPng(new File([r.download],'view.png'));
 assert.deepEqual([im.width,im.height],[3,1]);assert.deepEqual([...im.data],[0,0,0,255,gray,gray,gray,255,255,255,255,255]);
}
const pgm=(s,tail)=>Buffer.concat([Buffer.from(s),Buffer.from(tail)]);
assert.deepEqual([...readBinaryPgm(pgm('P5\n1 1\n255\n',[10])).rgba],[10,10,10,255]);
assert.throws(()=>readBinaryPgm(pgm('P5\n1 1\n15\n',[16])),/exceeds/);
assert.throws(()=>readBinaryPgm(pgm('P5\n1 1\n255\n',[1,2])),/exactly/);
assert.throws(()=>readBinaryPgm(pgm('P5\n769 1\n255\n',[42])),/dimensions/);

for(const [name,axis,w,h,expected] of [
 ['row-focus.png','Horizontal',3,3, [60,120,180].flatMap(n=>Array(3).fill([n,n,n,255]).flat())],
 ['alpha-focus.png','Vertical',3,1,[200,30,0,128,200,30,0,255,200,30,0,128]],
]){
 const r=await pngFocusBand(sample(name),axis,2,2,1,1);
 const im=await openBoundedRgbPng(new File([r.download],'focus.png'));
 assert.deepEqual([im.width,im.height],[w,h]);assert.deepEqual([...im.data],expected);
}
await assert.rejects(()=>pngFocusBand(sample('alpha-focus.png'),'Vertical',2,4,1,1),/focus band/);
console.log('B44 raster: six exact guide fixtures (ICC byte hashes, grayscale, premultiplied focus) and negative bounds passed');
