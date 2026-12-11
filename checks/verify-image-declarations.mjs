import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {edgeDiscontinuities,jpegEncoding,webpTimeline} from '../lib/image-declarations.ts';
import {fileTools,runFileTool} from '../lib/file-tools.ts';

const files=new URL('../public/samples/image-declarations/',import.meta.url);
async function local(name){return new File([await readFile(new URL(name,files))],name);}
const baseline=await local('baseline-photo.jpg');
const a=await jpegEncoding(baseline);
assert.deepEqual([a.width,a.height,a.mode,a.scans,a.components.map(c=>[c.horizontal,c.vertical])],[24,16,'Baseline',1,[[2,2],[1,1],[1,1]]]);
const progressive=await local('progressive-poster.jpg');
const b=await jpegEncoding(progressive);
assert.deepEqual([b.width,b.height,b.mode,b.scans,b.components.map(c=>[c.horizontal,c.vertical])],[24,16,'Progressive',10,[[1,1],[1,1],[1,1]]]);
const once=await local('demo-once.webp'),repeated=await local('demo-repeat.webp');
const c=await webpTimeline(once),d=await webpTimeline(repeated);
assert.deepEqual([c.width,c.height,c.loopCount,c.onePassMs,c.frames.map(f=>f.durationMs)],[12,8,1,300,[90,210]]);
assert.deepEqual([d.loopCount,d.onePassMs,d.frames.map(f=>[f.startMs,f.durationMs])],[0,600,[[0,120],[120,80],[200,400]]]);
for(const [read,file] of [[jpegEncoding,baseline],[jpegEncoding,progressive],[webpTimeline,once],[webpTimeline,repeated]]){
 for(const to of [0,4,28,file.size-1])await assert.rejects(()=>read(new File([file.slice(0,to)],file.name)));
}
await assert.rejects(()=>webpTimeline(baseline),/animated WebP/);
await assert.rejects(()=>jpegEncoding(new File([new Uint8Array(16*1024*1024+1)],'oversize.jpg')),/16 MiB/);
const gradients=new Uint8ClampedArray([50,50,50,255,50,50,50,255,50,50,50,255,250,50,50,255,50,50,50,255,50,50,50,255]);
assert.deepEqual(edgeDiscontinuities(gradients,2,3,255,25),{leftRight:{pairs:3,aboveThreshold:1,maximumRgbStep:200},topBottom:{pairs:2,aboveThreshold:0,maximumRgbStep:0}});
assert.equal(edgeDiscontinuities(gradients,2,3,255,200).leftRight.aboveThreshold,0,'strictly above threshold');
const alpha=new Uint8ClampedArray([63,7,180,0,255,255,255,255,0,0,0,0,0,0,0,0]);
assert.equal(edgeDiscontinuities(alpha,2,2,255,25).leftRight.aboveThreshold,0);
assert.equal(edgeDiscontinuities(alpha,2,2,0,25).leftRight.maximumRgbStep,255);
for (const [slug, file] of [['jpeg-encoding-inspector',baseline],['webp-animation-timeline',once],['png-tile-seam-audit',await local('partially-mismatched-tile.png')]]){
 const t=fileTools.find(x=>x.slug===slug);
 assert.deepEqual(new Uint8Array(await t.sample()[0].arrayBuffer()),new Uint8Array(await file.arrayBuffer()));
 if(!t.browserOnly)assert.equal((await runFileTool(slug,[file])).download.type,'application/json');
}
console.log('PASS: JPEG baseline/progressive sampling and scans; WebP once/repeat storage; PNG matte exact seam arithmetic; size/truncation and input fixture bytes.');
