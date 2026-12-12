import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {jpegEncoding} from '../lib/image-declarations.ts';
import {makeBinaryPbm,makeMatteProof,seamStats} from '../lib/raster-b43.ts';
import {openBoundedRgbPng} from '../lib/raster-b38.ts';
import {rasterB43Guides} from '../lib/raster-b43-guides.ts';
import {rasterB43Sample} from '../lib/raster-b43-samples.ts';
assert.equal(rasterB43Guides.length,6);
for(const {sampleAsset} of rasterB43Guides){
 const name=sampleAsset.split('/').at(-1), fixture=await readFile(new URL('../public'+sampleAsset,import.meta.url));
 assert.deepEqual(Buffer.from(await rasterB43Sample(name).arrayBuffer()),fixture);
}
const p1=await makeMatteProof(rasterB43Sample('badge.png'),'Side by side');
const png=await openBoundedRgbPng(new File([p1.download],'proof.png'));
assert.deepEqual([png.width,png.height],[12,1]);
assert.deepEqual([...png.data.slice(0,8)],[250,250,250,255,255,255,255,255]);
assert.deepEqual([...png.data.slice(-8)],[250,250,250,255,24,24,24,255]);
const p2=await makeMatteProof(rasterB43Sample('soft-edge.png'),'Stacked');
const stacked=await openBoundedRgbPng(new File([p2.download],'proof.png'));
assert.deepEqual([stacked.width,stacked.height],[2,10]);
assert.deepEqual([...stacked.data.slice(0,8)],[255,127,127,255,0,0,255,255]);
assert.deepEqual([...stacked.data.slice(-8)],[140,12,12,255,0,0,255,255]);
const q1=await makeBinaryPbm(rasterB43Sample('packing.png'),128);
assert.deepEqual(Buffer.from(await q1.download.arrayBuffer()),Buffer.concat([Buffer.from('P4\n9 1\n'),Buffer.from([128,128])]));
const q2=await makeBinaryPbm(rasterB43Sample('alpha-mark.png'),100);
assert.deepEqual(Buffer.from(await q2.download.arrayBuffer()),Buffer.concat([Buffer.from('P4\n4 1\n'),Buffer.from([48])]));
await assert.rejects(()=>makeBinaryPbm(rasterB43Sample('alpha-mark.png'),0),/whole threshold/);
await assert.rejects(()=>makeMatteProof(rasterB43Sample('badge.png'),'Other'),/proof layout/);
for(const axis of [0,1]){
 const file=rasterB43Sample(axis?'horizontal-grid.jpg':'vertical-grid.jpg'),{width,height}=await jpegEncoding(file);
 assert.deepEqual([width,height],[24,24]);
 const data=Uint8Array.from({length:4*width*height},(_,i)=>i%4===3?255:32+64*Math.floor((axis?Math.floor(i/4/width):Math.floor(i/4)%width)/8));
 const s=seamStats({width,height,data}),strong=axis?s.horizontalSeams:s.verticalSeams,flat=axis?s.verticalSeams:s.horizontalSeams;
 assert.deepEqual(strong,{boundaryPairs:48,interiorPairs:96,boundaryMean:64,interiorMean:0});
 assert.deepEqual(flat,{boundaryPairs:48,interiorPairs:96,boundaryMean:0,interiorMean:0});
}
await assert.rejects(()=>jpegEncoding(rasterB43Sample('badge.png')),/complete.*JPEG/);
// Add a valid big-endian EXIF IFD0 with orientation 6 to the square vertical guide.
const jpg=Buffer.from(await rasterB43Sample('vertical-grid.jpg').arrayBuffer());
const app1=Buffer.from('ffe100224578696600004d4d002a00000008000101120003000000010006000000000000','hex');
const oriented=new File([jpg.subarray(0,2),app1,jpg.subarray(2)],'square-oriented.jpg');
assert.equal((await jpegEncoding(oriented)).width,24);
await assert.rejects(()=>jpegEncoding(oriented,{rejectApp1:true}),/without APP1 metadata/);
console.log('B43 raster: all six native guide fixtures and bounds passed');
