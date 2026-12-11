import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {getFileTool,runFileTool} from '../lib/file-tools.ts';
import {mediaReviewGuides} from '../lib/media-review-guides.ts';
const clean='wav-metadata-clean-copy',loop='wav-loop-boundary-audit',compare='srt-text-revision-compare';
const files=async(...paths)=>Promise.all(paths.map(async p=>new File([await readFile(new URL('../public'+p,import.meta.url))],p.split('/').pop())));
const d='/samples/media-review/';
const run=async(slug,paths,values={})=>runFileTool(slug,await files(...paths),values);
const json=async r=>JSON.parse(await r.download.text());
for(const [source,expected,channels,rate] of [['/samples/media-delivery/mono-8k-tagged.wav',Array.from({length:80},(_,i)=>200*i-8000),1,8000],[d+'stereo-notes.wav',Array.from({length:8},(_,i)=>[25*i,-25*i || 0]).flat(),2,16000]]){
 const result=await run(clean,[source]),out=Buffer.from(await result.download.arrayBuffer()),v=new DataView(out.buffer,out.byteOffset,out.byteLength);
 assert.equal(result.download.type,'audio/wav');
 assert.equal(out.subarray(0,4).toString(),'RIFF');
 assert.equal(out.subarray(8,16).toString(),'WAVEfmt ');
 assert.equal(out.subarray(36,40).toString(),'data');
 assert.equal(v.getUint32(16,true),16);
 assert.equal(v.getUint32(4,true),out.length-8);
 assert.equal(v.getUint32(40,true),expected.length*2);
 assert.equal(v.getUint16(22,true),channels);
 assert.equal(v.getUint32(24,true),rate);
 assert.equal(out.length,44+expected.length*2);
 assert.deepEqual(expected.map((_,i)=>v.getInt16(44+i*2,true)),expected);
}
const even=await json(await run(loop,[d+'loop-cycle.wav'],{start:'0',end:'8'}));
assert.deepEqual(even,{sampleRate:8000,channels:1,sourceFrames:8,startFrame:0,endFrameExclusive:8,loopFrames:8,stats:[{channel:'Mono',jump:500,jumpPercentFullScale:500/32768*100,incomingToSeamSlopeChange:0,seamToOutgoingSlopeChange:0}]});
const stereo=await json(await run(loop,[d+'stereo-seam.wav'],{start:'2',end:'8'}));
assert.deepEqual(stereo,{sampleRate:8000,channels:2,sourceFrames:10,startFrame:2,endFrameExclusive:8,loopFrames:6,stats:[{channel:'Left',jump:0,jumpPercentFullScale:0,incomingToSeamSlopeChange:500,seamToOutgoingSlopeChange:300},{channel:'Right',jump:4000,jumpPercentFullScale:4000/32768*100,incomingToSeamSlopeChange:5000,seamToOutgoingSlopeChange:5000}]});
const wording=await json(await run(compare,[d+'wording-reference.srt',d+'wording-candidate.srt']));
assert.deepEqual(wording,{referenceCueCount:3,candidateCueCount:3,unchangedCueCount:1,changedCueIds:['2'],removedCueIds:['6'],addedCueIds:['14']});
const bilingual=await json(await run(compare,[d+'bilingual-reference.srt',d+'bilingual-candidate.srt']));
assert.deepEqual(bilingual,{referenceCueCount:3,candidateCueCount:3,unchangedCueCount:1,changedCueIds:['1','3'],removedCueIds:[],addedCueIds:[]});
await assert.rejects(()=>run(loop,[d+'loop-cycle.wav'],{start:'2',end:'5'}),/at least four/);
await assert.rejects(()=>run(loop,[d+'loop-cycle.wav'],{start:'1',end:'9'}),/wholly inside/);
await assert.rejects(()=>runFileTool(clean,[new File(['bad'],'bad.wav')]),/PCM16 WAV/);
const dup=new File(['2\n00:00:00,000 --> 00:00:01,000\nTest.\n\n0002\n00:00:01,000 --> 00:00:02,000\nAgain.'],'dup.srt');
await assert.rejects(()=>runFileTool(compare,[dup,dup]),/duplicate numeric cue IDs/);
for(const slug of [clean,loop,compare]){
 assert.equal(mediaReviewGuides.filter(g=>g.tool===slug).length,2);
 assert.ok((await runFileTool(slug,getFileTool(slug).sample())).download.size);
}
console.log('PASS: six media review guides, exact WAV PCM cleanup, loop seam arithmetic, cue diff and malformed input.');
