import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {alphaSilhouette,nineSliceResize,rgbMaskPack} from '../lib/raster-b28.ts';
import {rasterB28Guides} from '../lib/raster-b28-guides.ts';
import {rasterB28Sample} from '../lib/raster-b28-samples.ts';
const gray=(v,a=255)=>[v,v,v,a];
const raster=(width,height,pixels)=>({width,height,data:new Uint8ClampedArray(pixels.flat())});
const same=(got,width,height,pixels)=>assert.deepEqual(got,raster(width,height,pixels));
const red=[255,0,0,255],green=[0,255,0,255],blue=[0,0,255,255], clear=gray(0,0),G=vs=>vs.map(v=>gray(v));
const plain={left:1,right:1,top:1,bottom:1};
const widget=raster(3,3,[red,gray(32),green,gray(48),clear,gray(80),blue,gray(96),gray(224)]);
same(nineSliceResize(widget,5,4,plain),5,4,[
 red,gray(32),gray(32),gray(32),green,
 gray(48),clear,clear,clear,gray(80),
 gray(48),clear,clear,clear,gray(80),
 blue,gray(96),gray(96),gray(96),gray(224)
]);
const caption=raster(5,3,G(Array.from({length:15},(_,i)=>(i+1)*10)));
same(nineSliceResize(caption,4,4,{...plain,left:2}),4,4,G([10,20,30,50,60,70,80,100,60,70,80,100,110,120,130,150]));
const badge=alphaSilhouette(raster(3,3,[red,green,blue,red,clear,blue,red,green,blue]),128);
assert.deepEqual([badge.visible,badge.runs],[8,4]);
assert.match(badge.svg,/ d="M0 0h3v1h-3zM0 1h1v1h-1zM2 1h1v1h-1zM0 2h3v1h-3z"\/>/);
const stamp=alphaSilhouette(raster(4,1,[gray(255,0),gray(0,63),gray(180,64),gray(22)]),64);
assert.deepEqual([stamp.visible,stamp.runs],[2,1]);
assert.match(stamp.svg,/viewBox="0 0 4 1"><path fill="#000000" d="M2 0h2v1h-2z"\/>/);
same(rgbMaskPack(raster(2,1,G([255,100])),raster(2,1,G([0,128])),raster(2,1,G([64,200]))),2,1,[[255,0,64,255],[100,128,200,255]]);
same(rgbMaskPack(raster(2,2,G([255,128,64,0])),raster(2,2,G([10,20,30,40])),raster(2,2,G([0,0,255,255]))),2,2,[[255,10,0,255],[128,20,0,255],[64,30,255,255],[0,40,255,255]]);
assert.throws(()=>nineSliceResize(widget,3,2,plain),/Leave at least one center pixel/);
assert.throws(()=>nineSliceResize(widget,2048,2048,plain),/1,048,576/);
assert.throws(()=>nineSliceResize(widget,3,3,{...plain,left:-1}),/Leave at least one/);
assert.throws(()=>alphaSilhouette(widget,0),/minimum alpha/);
assert.throws(()=>alphaSilhouette(raster(256,256,Array.from({length:65536},(_,i)=>i%2===0?red:clear)),128),/too detailed/);
assert.equal(alphaSilhouette(raster(1,1,[clear]),255).visible,0);
const one=raster(1,1,[gray(10)]);
assert.throws(()=>rgbMaskPack(one,raster(1,1,[red]),one),/Green mask must be opaque grayscale/);
assert.throws(()=>rgbMaskPack(one,one,raster(1,1,[gray(40,254)])),/Blue mask must be opaque grayscale/);
assert.throws(()=>rgbMaskPack(one,one,raster(2,1,G([0,0]))),/same width and height/);
assert.equal(rasterB28Guides.length,6);
for(const f of rasterB28Sample('widget-panel','notched-badge','detail','wear','material'))
 assert.deepEqual(new Uint8Array(await f.arrayBuffer()),new Uint8Array(await readFile(new URL('../public/samples/png-raster-b28/'+f.name,import.meta.url))));
console.log('PASS raster B28: all six tool results, corner and edge dimensions, silhouette geometry and limits, true RGB channel packing, invalid inputs and fixture integrity');
