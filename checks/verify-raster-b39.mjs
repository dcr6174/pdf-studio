import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {makeSkeleton,makeTwirl,makeDepthFog} from '../lib/raster-b39.ts';
import {decodePngScanlines,encodeRgba} from '../lib/b35-raster-archive.ts';

const fixture=async name=>new File([await readFile(new URL('../public/samples/raster-b39/'+name,import.meta.url))],name,{type:'image/png'});
async function pixels(result){
 const a=new Uint8Array(await result.download.arrayBuffer()),view=new DataView(a.buffer),w=view.getUint32(16),h=view.getUint32(20),chunks=[];
 assert.equal(a[25],6);
 for(let p=8;p<a.length;){
  const n=view.getUint32(p);
  if(view.getUint32(p+4)===0x49444154)chunks.push(a.subarray(p+8,p+8+n));
  p+=12+n;
 }
 return {w,h,rgba:await decodePngScanlines(chunks,w,h)};
}
const point=(r,x,y)=>Array.from(r.rgba.subarray((y*r.w+x)*4,(y*r.w+x+1)*4));
const first=await pixels(await makeSkeleton(await fixture('sign-stroke.png'),128));
assert.deepEqual([first.w,first.h],[9,7]);
assert.deepEqual([...first.rgba.keys()].filter(i=>i%4===3&&first.rgba[i]).map(i=>(i-3)/4),[22,31]);
assert.deepEqual(point(first,4,2),[255,255,255,255]);
const frame=await pixels(await makeSkeleton(await fixture('faint-frame.png'),220));
assert.equal(frame.rgba.filter((v,i)=>i%4===3&&v).length,20);
assert.equal(point(frame,4,4)[3],0);
for(let y=0;y<9;y++){assert.equal(point(frame,0,y)[3],0);assert.equal(point(frame,8,y)[3],0);}
const four=await pixels(await makeTwirl(await fixture('four-signals.png'),3,3,2,180));
assert.deepEqual(point(four,3,4),[20,180,30,255]);
assert.deepEqual(point(four,4,3),[235,20,20,255]);
assert.deepEqual(point(four,0,0),[20,25,10,255]);
const corner=await pixels(await makeTwirl(await fixture('corner-spiral.png'),1,1,2,-180));
assert.deepEqual(point(corner,1,0),[190,15,220,255]);
assert.deepEqual(point(corner,1,1),[252,80,12,105]);
assert.deepEqual(point(corner,5,4),[30,222,120,255]);
const ridge=await pixels(await makeDepthFog(await fixture('ridge-scene.png'),await fixture('ridge-depth.png'),'#c8dcf0',60,'White'));
assert.deepEqual([...ridge.rgba],[40,80,120,255,88,122,156,170,136,164,192,255]);
const charcoal=await pixels(await makeDepthFog(await fixture('charcoal-scene.png'),await fixture('charcoal-depth.png'),'#28323c',50,'Black'));
assert.deepEqual([...charcoal.rgba],[160,130,100,255,130,110,90,255,100,90,80,128,160,130,100,0]);
const encoded=async(w,h)=>new File([await encodeRgba(w,h,new Uint8Array(w*h*4))],'generated.png');
await assert.rejects(makeSkeleton(await encoded(1,1),128),/No pixels/);
await assert.rejects(makeSkeleton(await encoded(385,1),128),/384/);
await assert.rejects(makeSkeleton(await fixture('sign-stroke.png'),256),/Alpha threshold/);
await assert.rejects(makeTwirl(await fixture('four-signals.png'),7,3,1,180),/Center X/);
await assert.rejects(makeTwirl(await fixture('four-signals.png'),1,3,1,721),/Angle/);
await assert.rejects(makeTwirl(new File(['not PNG'],'fake.png'),1,3,1,180),/signature/);
await assert.rejects(makeDepthFog(await fixture('ridge-scene.png'),await fixture('charcoal-depth.png'),'#c8dcf0',60,'White'),/identical dimensions/);
await assert.rejects(makeDepthFog(await fixture('ridge-scene.png'),await fixture('ridge-scene.png'),'#c8dcf0',60,'White'),/must be opaque/);
await assert.rejects(makeDepthFog(await fixture('ridge-scene.png'),await fixture('ridge-depth.png'),'oops',60,'White'),/#RRGGBB/);
console.log('B39 image: six decoded output PNGs; limits, appearance, direction, invalid files and depth validation passed');
