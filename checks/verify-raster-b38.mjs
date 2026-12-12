import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {makeDistance,makePalette,makeWidth,parsePalette,signedDistance,reduceWidth} from '../lib/raster-b38.ts';
import {decodePngScanlines,encodeRgba} from '../lib/b35-raster-archive.ts';

const fixture=async name=>new File([await readFile(new URL('../public/samples/raster-b38/'+name,import.meta.url))],name,{type:'image/png'});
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
const gray=(rgba)=>Array.from(rgba.filter((_,i)=>i%4===0));
const cross=await pixels(await makeDistance(await fixture('cross-silhouette.png'),128,4));
assert.deepEqual([cross.w,cross.h],[5,5]);
assert.deepEqual([gray(cross.rgba)[12],gray(cross.rgba)[10],gray(cross.rgba)[0]],[173,160,64]);
assert(Array.from(cross.rgba.filter((_,i)=>i%4===3)).every(n=>n===255));
assert.deepEqual(gray((await pixels(await makeDistance(await fixture('coverage-stair.png'),200,2))).rgba),[0,0,64,192,255,255]);
assert.deepEqual([...signedDistance({width:1,height:1,data:Uint8Array.of(2,3,4,255)},1,16)],[255,255,255,255]);
assert.deepEqual([...signedDistance({width:1,height:1,data:Uint8Array.of(2,3,4,0)},1,16)],[0,0,0,255]);
await assert.rejects(makeDistance(await fixture('coverage-stair.png'),128,17),/radius/);
const brand=await pixels(await makePalette(await fixture('brand-swatches.png'),'#16204c, #faaf36'));
assert.deepEqual([...brand.rgba],[22,32,76,255,250,175,54,255,250,175,54,90,70,31,16,0]);
const icon=await pixels(await makePalette(await fixture('two-tone-icon.png'),'#000000 #ffffff'));
assert.deepEqual([...icon.rgba],[0,0,0,255,0,0,0,119,255,255,255,201,255,255,255,255]);
assert.throws(()=>parsePalette('#000000 #000000'),/distinct/);
assert.throws(()=>parsePalette('#abc #ffffff'),/#RRGGBB/);
const first=await pixels(await makeWidth(await fixture('logo-gutter.png'),2));
const row=[20,40,60,255,20,40,60,255,240,180,40,255,10,60,20,255];
assert.deepEqual([first.w,first.h],[4,3]);
assert.deepEqual([...first.rgba],[...row,...row,...row]);
const second=await pixels(await makeWidth(await fixture('padded-label.png'),1));
assert.deepEqual([second.w,second.h],[5,3]);
assert.deepEqual([...second.rgba.slice((1*5+2)*4,(1*5+4)*4)],[235,65,25,255,40,55,230,150]);
assert.throws(()=>reduceWidth({width:1,height:1,data:Uint8Array.of(0,0,0,0)},1),/leave at least/);
await assert.rejects(makeDistance(new File(['not PNG'],'bad.png'),1,2),/signature/);
const wide=new File([await encodeRgba(769,1,new Uint8Array(769*4))],'large.png');
await assert.rejects(makeDistance(wide,1,1),/768/);
console.log('B38 raster: six native PNG fixtures, transparencies, field/file bounds and error paths passed');
