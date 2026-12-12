import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import JSZip from 'jszip';
import {getFileTool,runFileTool} from '../lib/file-tools.ts';
import {decodeWav} from '../lib/wav-audio.ts';
import {matchReferenceRms,wavDifferenceMonitor,splitSrtAtCut} from '../lib/media-workflow-b27.ts';
import {mediaWorkflowB27Guides} from '../lib/media-workflow-b27-guides.ts';
const cases=JSON.parse(readFileSync(new URL('./media-workflow-b27-cases.json',import.meta.url),'utf8'));
assert.equal(cases.length,6);assert.equal(mediaWorkflowB27Guides.length,6);
for(const c of cases){
 const tool=getFileTool(c.tool);assert.ok(tool);
 assert.ok(mediaWorkflowB27Guides.some(x=>x.tool===c.tool&&x.slug===c.slug));
 const assets=c.assets.map(name=>new File([readFileSync(new URL('../public/samples/media-b27/'+name,import.meta.url))],name));
 const result=await runFileTool(tool.slug,assets,c.parts?{cut:String(c.cut)}:c.peak?{ceiling:String(c.peak)}:{});
 assert.ok(result.summary.includes(c.summary),result.summary);
 if(c.parts){
  const zip=await JSZip.loadAsync(await result.download.arrayBuffer());
  assert.deepEqual(Object.keys(zip.files),['part-1.srt','part-2.srt']);
  assert.deepEqual(await Promise.all(Object.values(zip.files).map(file=>file.async('string'))),c.parts);
 }else{
  const actual=decodeWav(await result.download.arrayBuffer());
  const expected=Array.from({length:3200},(_,i)=>c.pcm[Math.floor(i/20)%2]).flat();
  assert.equal(actual.rate,8000);assert.equal(actual.channels,c.pcm[0].length);assert.deepEqual([...actual.samples],expected);
 }
 const demo=await runFileTool(tool.slug,tool.sample(),{});assert.ok(demo.download.size>0);
 await assert.rejects(()=>runFileTool(tool.slug,[new File(['not audio or captions'],'wrong.txt'),...assets.slice(1)],c.parts?{cut:String(c.cut)}:{}));
}
const wav=(a,channels=1)=>({rate:8000,channels,samples:Int16Array.from(a)});
assert.deepEqual([...wavDifferenceMonitor(wav([32767,-32768,1,-1]),wav([-32768,32767,0,0])).audio.samples],[-32767,32767,0,0]);
assert.throws(()=>wavDifferenceMonitor(wav([1]),wav([1,2])),/number of frames/);
assert.throws(()=>matchReferenceRms(wav([1]),wav([0]),32767),/non-silent/);
assert.throws(()=>matchReferenceRms(wav([1]),wav([1]),0),/ceiling/);
assert.equal(matchReferenceRms(wav([32000]),wav([1]),32767).gain,16);
assert.throws(()=>splitSrtAtCut([{start:0,end:20,text:'test',settings:false}],20),/each part/);
assert.throws(()=>splitSrtAtCut([{start:0,end:20,text:'a',settings:false},{start:15,end:30,text:'b',settings:false}],16),/overlapping/);
assert.throws(()=>splitSrtAtCut([{start:0,end:20,text:'<i>test</i>',settings:false}],10),/markup/);
console.log('PASS six Batch27 media guide vectors, exact WAV PCM and ZIP parts, invalid input and scope limits.');
