import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {attachmentSetBudget,makeEdgeUpscale,makeContrast,pixelEdgeUpscale} from '../lib/raster-b42.ts';
import {openBoundedRgbPng} from '../lib/raster-b38.ts';
const b='../public/samples/raster-b42/';
const fixture=async name=>new File([await readFile(new URL(b+name,import.meta.url))],name,{type:'image/png'});
const selected=r=>r.entries.filter(v=>v.chosen).map(v=>v.fileNumber);
const sizes=await Promise.all([1,2,3,4,5].map(async n=>(await fixture('budget-'+n+'.png')).size));
assert.deepEqual(sizes,[100,120,145,175,210]);
let r=attachmentSetBudget(sizes.slice(0,4),380);
assert.deepEqual([selected(r),r.chosenBytes,r.unusedBytes],[[1,2,3],365,15]);
r=attachmentSetBudget([100,120,145,210],480);
assert.deepEqual([selected(r),r.chosenBytes,r.unusedBytes],[[2,3,4],475,5]);
assert.deepEqual(selected(attachmentSetBudget([1,2,2,3],4)),[1,4]);
assert.deepEqual(selected(attachmentSetBudget([100,200],1)),[]);
assert.throws(()=>attachmentSetBudget([1,0],4),/nonempty/);
assert.throws(()=>attachmentSetBudget(Array(13).fill(5),100),/2–12/);
assert.throws(()=>attachmentSetBudget([1,1],0),/maximum bytes/);
for(const [name,w,h,probes,fn] of [
 ['pixel-stair.png',6,6,[[2,2,[0,0,0,255]],[3,2,[255,255,255,255]],[2,3,[255,255,255,255]],[3,3,[255,255,255,255]]],makeEdgeUpscale],
 ['alpha-corner.png',6,6,[[2,2,[25,100,180,200]],[0,0,[0,0,0,0]],[3,3,[0,0,0,0]],[3,2,[255,255,255,255]]],makeEdgeUpscale],
 ['three-tones.png',5,1,[0,100,100,150,150].map((v,i)=>[i,0,[v,v,v,255]]),f=>makeContrast(f,1)],
 ['transparent-proof.png',3,2,[[1,0,[70,70,70,220]],[0,0,[0,0,0,0]],[0,1,[20,20,20,255]]],f=>makeContrast(f,1)],
]){
 const out=await fn(await fixture(name));
 const pic=await openBoundedRgbPng(new File([out.download],'result.png',{type:'image/png'}));
 assert.deepEqual([pic.width,pic.height],[w,h],name);
 for(const [x,y,expect] of probes)assert.deepEqual(Array.from(pic.data.slice((y*w+x)*4,(y*w+x+1)*4)),expect,name);
}
assert.throws(()=>pixelEdgeUpscale({width:385,height:1,data:new Uint8Array(1540)}),/384/);
await assert.rejects(()=>makeContrast(new File(['bad'],'bad.png'),1),/PNG/);
console.log('PASS B42: six real input guide outcomes, exact budget selection, native RGBA probes and fail-closed bounds.');
