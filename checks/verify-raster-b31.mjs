import assert from 'node:assert/strict';
import {inflateSync} from 'node:zlib';
import {indexedPng,polygonCutout,composite} from '../lib/raster-b31.ts';
const R=[255,0,0,255],B=[0,0,255,255],G=[0,255,0,255],T=[0,0,0,0],H=[255,0,0,128],M=[128,0,127,255];
const raster=(width,height,p)=>({width,height,data:Uint8ClampedArray.from(p.flat())});
async function unpack(result,palette,alpha,row){
 const b=Buffer.from(await result.blob.arrayBuffer());let p=8;const chunks=new Map();
 while(p<b.length){const n=b.readUInt32BE(p),type=b.toString('ascii',p+4,p+8);chunks.set(type,b.subarray(p+8,p+8+n));p+=12+n;}
 assert.equal(chunks.get('IHDR')[9],3);assert.deepEqual([...chunks.get('PLTE')],palette);
 assert.deepEqual(chunks.has('tRNS')?[...chunks.get('tRNS')]:[],alpha);
 assert.deepEqual([...inflateSync(chunks.get('IDAT'))],row);
}
await unpack(await indexedPng(raster(3,2,[R,B,R,B,R,B])),[255,0,0,0,0,255],[],[0,0,1,0,0,1,0,1]);
await unpack(await indexedPng(raster(4,1,[T,H,R,H])),[0,0,0,255,0,0,255,0,0],[0,128],[0,0,1,2,1]);
assert.deepEqual([...polygonCutout(raster(3,3,Array(9).fill(R)),'0,0;3,0;0,3').image.data],[R,R,R,R,R,T,R,T,T].flat());
assert.deepEqual([...polygonCutout(raster(3,3,Array(9).fill(R)),'0,0;3,0;3,1;1,1;1,3;0,3').image.data],[R,R,R,R,T,T,R,T,T].flat());
assert.deepEqual([...composite(raster(3,2,Array(6).fill(B)),raster(2,1,[H,T]),1,0).data],[B,M,B,B,B,B].flat());
assert.deepEqual([...composite(raster(2,2,[T,T,T,T]),raster(1,2,[G,H]),1,0).data],[T,G,T,H].flat());
await assert.rejects(indexedPng(raster(257,1,Array.from({length:257},(_,i)=>[i%256,Math.floor(i/256),0,255]))),/More than 256/);
assert.throws(()=>polygonCutout(raster(3,3,Array(9).fill(R)),'0,0;3,3;3,0;0,3'),/cross or touch/);
assert.throws(()=>polygonCutout(raster(3,3,Array(9).fill(R)),'0,0;4,0;0,3'),/within the canvas/);
assert.throws(()=>composite(raster(1,1,[B]),raster(1,1,[R]),1,0),/must fit/);
console.log('B31 PNG: six output oracles and negative bounds passed.');
