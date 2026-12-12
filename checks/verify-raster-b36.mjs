import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {repairRectangle,exposePair,splitFrequency} from '../lib/raster-b36.ts';
import {getFileTool} from '../lib/file-tools.ts';
import {rasterB36Guides} from '../lib/raster-b36-guides.ts';

const image=(width,height,fn)=>({width,height,data:Uint8Array.from(Array.from({length:width*height},(_,i)=>[...fn(i%width,Math.floor(i/width)),255]).flat())});
for(const [width,height,x,y,w,h] of [[9,7,2,2,3,2],[12,8,4,3,4,3]]){
 const original=image(width,height,(i,j)=>[40+i*4+j*11,50+i*7+j*6,80+i*3+j*2]);
 const bad={...original,data:new Uint8Array(original.data)};
 for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)bad.data.set([11,222,7,255],4*(j*width+i));
 assert.deepEqual(repairRectangle(bad,x,y,w,h),original.data);
 assert.throws(()=>repairRectangle(bad,0,y,w,h),/border|edge/);
 assert.throws(()=>repairRectangle(bad,x,y,65,h),/border|edge/);
}
for(const [short,long,expected] of [[20,94,81],[153,245,162]]){
 const a=image(4,3,()=>[short,short,short]),b=image(4,3,()=>[long,long,long]);
 assert.deepEqual(exposePair(a,b),image(4,3,()=>[expected,expected,expected]).data);
 assert.deepEqual(exposePair(b,a),exposePair(a,b));
 assert.throws(()=>exposePair(a,image(2,2,()=>[short,short,short])),/matching/);
 b.data[3]=0;assert.throws(()=>exposePair(a,b),/opaque/);
}
for(const r of [1,2,12]){
 const src=image(13,10,(i,j)=>[132+((i*j)%16),100+i*5+j*7,5+(i%2)*219]);
 const {base,positive,negative}=splitFrequency(src,r);
 for(let j=0;j<src.height;j++)for(let i=0;i<src.width;i++)for(let c=0;c<3;c++){
  const p=(j*src.width+i)*4+c;
  const win=[];
  for(let y=Math.max(0,j-r);y<Math.min(src.height,j+r+1);y++)for(let x=Math.max(0,i-r);x<Math.min(src.width,i+r+1);x++)win.push(src.data[(y*src.width+x)*4+c]);
  assert.equal(base[p],Math.round(win.reduce((a,b)=>a+b,0)/win.length));
  assert.equal(base[p]+positive[p]-negative[p],src.data[p]);
  assert.equal(positive[p]*negative[p],0);
 }
 assert.throws(()=>splitFrequency(src,13),/radius/);
}
assert.equal(new Set(rasterB36Guides.map(g=>g.tool)).size,3);
assert.equal(new Set(rasterB36Guides.map(g=>g.slug)).size,6);
for(const {tool,sampleAsset} of rasterB36Guides){
 assert(getFileTool(tool),tool);
 assert(readFileSync(new URL('../public'+sampleAsset,import.meta.url)).length>0,sampleAsset);
}
console.log('B36 raster: planar edge repairs, weighted exposures, exact clipped-boundary reconstruction and six guides passed.');
