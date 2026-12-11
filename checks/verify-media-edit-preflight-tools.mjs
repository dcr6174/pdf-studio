import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {getFileTool,runFileTool} from '../lib/file-tools.ts';
import {mediaEditPreflightGuides} from '../lib/media-edit-preflight-guides.ts';

const onset='wav-onset-alignment-audit',cut='wav-zero-cut-finder',index='srt-cue-index-csv';
const fixture=async name=>new File([await readFile(new URL('../public/samples/media-edit-preflight/'+name,import.meta.url))],name);
const run=async (slug,name,values)=>runFileTool(slug,[await fixture(name)],values);
const json=async result=>JSON.parse(await result.download.text());
const stereo=await json(await run(onset,'stereo-claps.wav')),mono=await json(await run(onset,'mono-interruptions.wav'));
assert.deepEqual(stereo,{sampleRate:8000,sourceFrames:9,thresholdPcmUnits:1000,sustainFrames:3,found:[{channel:'Left',firstFrame:3,seconds:.000375},{channel:'Right',firstFrame:5,seconds:.000625}],rightMinusLeftFrames:2});
assert.deepEqual(mono,{sampleRate:8000,sourceFrames:9,thresholdPcmUnits:1000,sustainFrames:3,found:[{channel:'Mono',firstFrame:5,seconds:.000625}],rightMinusLeftFrames:null});
assert.deepEqual((await json(await run(onset,'stereo-claps.wav',{threshold:'32000'}))).found.map(row=>row.firstFrame),[null,null]);
const nearest=await json(await run(cut,'mono-edit.wav'));
assert.deepEqual(nearest,{sampleRate:8000,sourceFrames:9,channel:'Mono',targetBeforeFrame:4,searchedBeforeFrames:[2,6],nearest:{beforeFrame:5,seconds:.000625,distanceFrames:1,kind:'sign-change'}});
const right=await json(await run(cut,'right-bed.wav',{channel:'Second',target:'3',radius:'2'}));
assert.deepEqual(right,{sampleRate:8000,sourceFrames:8,channel:'Right',targetBeforeFrame:3,searchedBeforeFrames:[1,5],nearest:{beforeFrame:2,seconds:.00025,distanceFrames:1,kind:'touches-zero'}});
assert.equal((await json(await run(cut,'right-bed.wav'))).nearest,null);
await assert.rejects(()=>run(cut,'mono-edit.wav',{channel:'Second'}),/requires a stereo WAV/);
await assert.rejects(()=>run(cut,'mono-edit.wav',{target:'9'}),/must be an integer from 1 to 8/);
const header='file_order,cue_id,start_ms,end_ms,duration_ms,gap_after_previous_ms\r\n';
assert.equal(await (await run(index,'rough-cut.srt')).download.text(),header+'1,001,1000,2500,1500,\r\n2,004,2000,3100,1100,-500\r\n3,004,5000,6500,1500,1900\r\n');
assert.equal(await (await run(index,'review-order.srt')).download.text(),header+'1,9,10000,11250,1250,\r\n2,2,6000,6900,900,-5250\r\n3,8,6900,8000,1100,0\r\n');
await assert.rejects(()=>runFileTool(index,[new File(['WEBVTT\n'],'bad.srt')]),/valid numbered UTF-8 SRT/);
assert.match(await (await runFileTool(index,[new File(['1\n0001:00:00,000 --> 0001:00:00,011\nTest.'],'long.srt')])).download.text(),/\b3600000,3600011,11,/);
for(const slug of [onset,cut,index]){
 assert.equal(mediaEditPreflightGuides.filter(g=>g.tool===slug).length,2);
 assert.ok((await runFileTool(slug,getFileTool(slug).sample())).download.size);
}
console.log('PASS: 6 media-edit guides, exact onset/zero-cut JSON and SRT cue CSV, invalid input and no-candidate cases.');
