import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {makeSafeArea,makeFringe,makeIsoTile} from '../lib/raster-b40.ts';
import {decodePngScanlines,encodeRgba} from '../lib/b35-raster-archive.ts';

const file=async name=>new File([await readFile(new URL('../public/samples/raster-b40/'+name,import.meta.url))],name,{type:'image/png'});
async function pixels(result){
 const bytes=new Uint8Array(await result.download.arrayBuffer()),v=new DataView(bytes.buffer),w=v.getUint32(16),h=v.getUint32(20),chunks=[];
 assert.equal(bytes[25],6);
 for(let p=8;p<bytes.length;){
  const size=v.getUint32(p);
  if(v.getUint32(p+4)===0x49444154)chunks.push(bytes.subarray(p+8,p+8+size));
  p+=size+12;
 }
 const data=await decodePngScanlines(chunks,w,h);
 return {w,h,get:(x,y)=>[...data.subarray((y*w+x)*4,(y*w+x+1)*4)]};
}
const card=await file('card.png'),image=await file('gradient.png'),tile=await file('quadrants.png');
const cases=[
 [await makeSafeArea(card,1,1,1,1),[8,6],[[1,1,[255,255,255,255]],[2,2,[35,100,170,255]],[0,0,[35,100,170,255]]]],
 [await makeSafeArea(await file('label.png'),3,2,1,0),[9,7],[[3,2,[0,0,0,255]],[2,3,[160,70,35,240]],[0,3,[180,220,30,0]],[7,6,[0,0,0,255]]]],
 [await makeFringe(image,2),[9,9],[[7,4,[120,40,160,255]],[4,4,[80,40,80,255]]]],
 [await makeFringe(await file('glass.png'),2),[5,5],[[1,0,[80,0,0,130]],[0,0,[0,0,0,0]]]],
 [await makeIsoTile(tile,8,'Front right'),[8,4],[[3,0,[240,20,30,255]],[5,1,[20,240,30,255]],[2,2,[20,30,240,255]],[0,0,[0,0,0,0]]]],
 [await makeIsoTile(await file('river.png'),12,'Front left'),[12,6],[[8,2,[25,80,200,150]],[3,2,[80,175,70,255]],[0,5,[0,0,0,0]]]],
];
for(const [result,size,probes] of cases){
 const decoded=await pixels(result);
 assert.deepEqual([decoded.w,decoded.h],size);
 for(const [x,y,p] of probes)assert.deepEqual(decoded.get(x,y),p,`${result.filename} ${x},${y}`);
}
const noEffect=await pixels(await makeFringe(image,0));assert.deepEqual(noEffect.get(7,4),[140,40,140,255]);
await assert.rejects(makeSafeArea(card,7,1,1,1),/two-pixel/);
await assert.rejects(makeFringe(image,49),/Edge separation/);
await assert.rejects(makeIsoTile(tile,7,'Front right'),/even tile width/);
await assert.rejects(makeIsoTile(card,8,'Front right'),/square source/);
await assert.rejects(makeIsoTile(tile,8,'bad'),/orientation/);
await assert.rejects(makeSafeArea(new File(['invalid'], 'bad.png'),1,1,1,1),/signature/);
const large=new File([await encodeRgba(769,1,new Uint8Array(769*4))],'large.png');
await assert.rejects(makeFringe(large,2),/768/);
console.log('PASS B40 native image: six guide output vectors, no-op and bounded refusals.');
