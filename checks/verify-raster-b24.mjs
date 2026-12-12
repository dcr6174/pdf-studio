import assert from 'node:assert/strict';
import {pngPencilPixels,pngCirclePixels,pngStitchPixels} from '../lib/raster-workflows.ts';
import {rasterB24Guides} from '../lib/raster-b24-guides.ts';
const grey=(n,a=255)=>[n,n,n,a];
const data=(pixels)=>Uint8ClampedArray.from(pixels.flat());
const white=grey(255), clear=grey(0,0), red=[255,0,0,255], blue=[0,0,255,255],green=[0,255,0,255];
assert.deepEqual(pngPencilPixels(data([grey(240),grey(60),grey(240)]),3,1,150,0), data([white,grey(75),white]));
assert.deepEqual(pngPencilPixels(data([clear,grey(100,128),grey(180)]),3,1,100,25),data([clear,grey(163,128),grey(236)]));
assert.throws(()=>pngPencilPixels(data([red]),1,1,401,0),/graphite strength/);
const first=pngCirclePixels(data(Array.from({length:60},(_,i)=>i%10<4?red:blue)),10,6,6,100,50);
const last=pngCirclePixels(data(Array.from({length:60},(_,i)=>i<24?red:green)),6,10,6,50,100);
assert.deepEqual([first.left,first.top,last.left,last.top],[4,0,0,4]);
for(const [frame,color] of [[first,blue],[last,green]]){
 for(const i of [0,5,30,35])assert.deepEqual([...frame.data.slice(i*4,(i+1)*4)],clear);
 assert.deepEqual([...frame.data.slice(14*4,15*4)],color);
 assert.equal(frame.data[7],143);
}
assert.throws(()=>pngCirclePixels(data([red]),1,1,2,50,50),/diameter/);
const beside=pngStitchPixels(data([red,red,red,red,red,red]),3,2,data(Array(6).fill(blue)),2,3,'Side by side','Start',0);
assert.deepEqual([beside.width,beside.height],[5,3]);
assert.deepEqual(beside.data,data([red,red,red,blue,blue,red,red,red,blue,blue,clear,clear,clear,blue,blue]));
const stack=pngStitchPixels(data(Array(4).fill(red)),4,1,data([blue,green,green,blue]),2,2,'Top to bottom','Center',1);
assert.deepEqual([stack.width,stack.height],[4,4]);
assert.deepEqual(stack.data,data([red,red,red,red,clear,clear,clear,clear,clear,blue,green,clear,clear,green,blue,clear]));
assert.throws(()=>pngStitchPixels(new Uint8ClampedArray(4096*4),4096,1,data([red]),1,1,'Side by side','Start',0),/combined image/);
assert.deepEqual(Object.values(Object.groupBy(rasterB24Guides,g=>g.tool)).map(x=>x.length),[2,2,2]);
console.log('Verified six batch 24 raster guide vectors plus argument and output bounds.');
