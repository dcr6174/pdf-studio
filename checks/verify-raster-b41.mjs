import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {makeIsolate,makeRing,photoAttachmentCheck} from '../lib/raster-b41.ts';
import {openBoundedRgbPng} from '../lib/raster-b38.ts';
import {rasterB41Sample} from '../lib/raster-b41-samples.ts';

const fixture=async name=>new File([await readFile(new URL('../public/samples/raster-b41/'+name,import.meta.url))],name);
async function png(result,size,probes){
 const {width,height,data}=await openBoundedRgbPng(new File([result.download],'result.png'));
 assert.deepEqual([width,height],size);
 for(const [x,y,expected] of probes)assert.deepEqual(Array.from(data.subarray((y*width+x)*4,(y*width+x)*4+4)),expected);
}
const a=await fixture('portrait-a.png'),b=await fixture('portrait-b.jpg'),c=await fixture('portrait-c.jpg'),land=await fixture('landscape.png');
let report=await photoAttachmentCheck([a,land],'PNG only',12,16,1000);
assert.deepEqual([report.matched,...report.entries.map(x=>x.issues)],[1,[],['Stored dimensions differ']]);
report=await photoAttachmentCheck([b,c,a],'JPEG only',12,16,600);
assert.deepEqual([report.matched,...report.entries.map(x=>x.issues)],[1,[],['Exceeds maximum bytes'],['Format differs']]);
assert.deepEqual(report.entries.map(x=>x.bytes),[520,633,84]);
assert.equal(JSON.stringify(report).includes('portrait'),false);
assert.equal((await photoAttachmentCheck([new File(['no'],'fake.jpg')],'JPEG only',12,16,1000)).entries[0].format,null);
assert.equal((await photoAttachmentCheck([new File([b,'extra'],'tail.jpg')],'JPEG only',12,16,1000)).matched,0);
assert.equal((await photoAttachmentCheck([new File([a],'mislabelled.jpg',{type:'image/jpeg'})],'PNG only',12,16,1000)).matched,1);
await assert.rejects(()=>photoAttachmentCheck([],'PNG only',12,16,1000),/1–8/);
await assert.rejects(()=>photoAttachmentCheck([a],'PNG only',0,16,1000),/Width/);

const game=await fixture('game-pieces.png'),badge=await fixture('badge-stray.png'),dial=await fixture('dial.png'),seal=await fixture('seal.png');
await png(await makeIsolate(game,1,1,128),[5,5],[[1,1,[40,80,150,255]],[1,2,[55,89,156,210]],[2,2,[100,90,20,255]],[3,3,[0,0,0,0]]]);
await png(await makeIsolate(badge,1,1,200),[5,5],[[1,1,[140,70,20,240]],[2,1,[0,0,0,0]],[3,1,[0,0,0,0]]]);
await assert.rejects(()=>makeIsolate(game,0,0,128),/seed pixel/);
await assert.rejects(()=>makeIsolate(game,5,0,128),/Seed X/);
await png(await makeRing(dial,4,4,2,4,8),[8,3],[[0,0,[120,80,10,255]],[2,0,[80,120,10,255]],[4,0,[40,80,10,255]],[6,0,[80,40,10,255]]]);
await png(await makeRing(seal,3,4,1,3,12),[12,3],[[0,2,[120,80,20,255]],[3,2,[60,140,20,255]],[6,2,[0,80,20,255]],[0,1,[100,80,20,140]]]);
await assert.rejects(()=>makeRing(dial,4,4,2,5,8),/outer circle/);
await assert.rejects(()=>makeRing(dial,4,4,2,2,8),/increasing radii/);
assert.deepEqual(new Uint8Array(await rasterB41Sample('portrait-a.png').arrayBuffer()),new Uint8Array(await a.arrayBuffer()));
console.log('B41 image six native examples passed: structural photo reports, retained RGBA region, and exact ring-strip mapping.');
