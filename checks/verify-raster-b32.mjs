import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {decodeTga,decodePpm,repairPoints,makeTga,makePpm} from '../lib/raster-b32.ts';
const root=new URL('../public/samples/png-raster-b32/',import.meta.url);
const p=(n)=>readFileSync(new URL(n,root));
const a=[['bottom-up-sign.tga',decodeTga,2,2,[255,0,0,255,0,255,0,255,0,0,255,255,255,255,0,255]],['right-origin-badge.tga',decodeTga,3,1,[0,0,255,255,255,0,0,128,255,0,0,128]],['plain-swatch.ppm',decodePpm,2,1,[255,0,136,255,0,255,119,255]],['high-depth-ramp.ppm',decodePpm,2,1,[0,128,255,255,255,64,0,255]]];
for (const [f,decode,w,h,rgba] of a){
 const bytes=p(f),r=decode(bytes);assert.deepEqual([r.width,r.height,...r.data],[w,h,...rgba],f);
 assert.throws(()=>decode(bytes.slice(0,-2)),Error);
 if(process.env.RASTER_B32_ORACLE){
  mkdirSync(process.env.RASTER_B32_ORACLE,{recursive:true});
  const out=await (decode===decodeTga?makeTga:makePpm)(new File([bytes],f));
  writeFileSync(process.env.RASTER_B32_ORACLE+'/'+f+'.png',new Uint8Array(await out.download.arrayBuffer()));
 }
}
const t=Uint8Array.from(p('right-origin-badge.tga'));t[18]=131;assert.throws(()=>decodeTga(t),/exceeds/);
const ppm=(s)=>new TextEncoder().encode(s);
assert.throws(()=>decodePpm(ppm('P3 1 1 10 11 0 0')),/exceeds/);
assert.throws(()=>decodePpm(ppm('P3 1024 1024 255 0 0 0')),/524/);
assert.throws(()=>decodePpm(ppm('P3 1 1 10 9 0 7 1')),/exactly/);
assert.deepEqual([...decodePpm(new Uint8Array([...ppm('P6 1 1 255 '),10,0,255])).data],[10,0,255,255]);
const flat=(colors,width,height)=>({width,height,data:Uint8ClampedArray.from(colors.flatMap(c=>[...c,255]))});
const x=[20,40,60],middle=flat([x,x,x,x,[255,255,255],x,x,x,x],3,3);
assert.deepEqual([...repairPoints(middle,'1,1').image.data],[...flat(Array(9).fill(x),3,3).data]);
const corners=flat([[0,0,0],[12,24,36],[90,90,90],[20,40,60],[40,80,120],[0,0,0]],3,2);
const repaired=repairPoints(corners,'0,0; 2,1');assert.equal(repaired.count,2);
assert.deepEqual([...repaired.image.data],[...flat([[16,32,48],[12,24,36],[90,90,90],[20,40,60],[40,80,120],[65,85,105]],3,2).data]);
assert.throws(()=>repairPoints(corners,'0,0; 0,0'),/duplicate/);
assert.throws(()=>repairPoints(corners,'8,1'),/in-bounds/);
assert.throws(()=>repairPoints(corners,'0,0; 1,0; 0,1'),/two/);
console.log('B32 image exact cases and rejects verified.');
