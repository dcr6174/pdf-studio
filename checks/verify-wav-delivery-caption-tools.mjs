import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runFileTool,getFileTool} from '../lib/file-tools.ts';
import {wavDeliveryCaptionGuides} from '../lib/wav-delivery-caption-guides.ts';
const get=async name=>new File([await readFile(new URL('../public/samples/media-delivery/'+name,import.meta.url))],name);
const resample='wav-sample-rate-converter',compare='wav-pcm-compare',speaker='srt-speaker-label-inventory';
const run=async(slug,names,opts={})=>runFileTool(slug,await Promise.all(names.map(get)),opts);
const pcm=async result=>{
 assert.equal(result.download.type,'audio/wav');
 const bytes=await result.download.arrayBuffer(),view=new DataView(bytes);
 const rate=view.getUint32(24,true),channels=view.getUint16(22,true);
 assert.equal(view.getUint32(40,true),bytes.byteLength-44);
 assert.equal(view.getUint16(20,true),1);
 assert.equal(view.getUint16(34,true),16);
 assert.equal(view.getUint16(32,true),channels*2);
 return {rate,channels,samples:Array.from({length:(bytes.byteLength-44)/2},(_,i)=>view.getInt16(44+2*i,true))};
};
const json=async result=>JSON.parse(await result.download.text());
const down=await pcm(await run(resample,['stereo-48k.wav'],{rate:'24000'}));
assert.deepEqual(down,{rate:24000,channels:2,samples:Array.from({length:240},(_,i)=>[80*i-9580,5990-40*i]).flat()});
const up=await pcm(await run(resample,['mono-8k.wav'],{rate:'16000'}));
assert.deepEqual(up,{rate:16000,channels:1,samples:Array.from({length:160},(_,i)=>Math.min(i,158)*100-8000)});
const tags=await json(await run(compare,['mono-8k.wav','mono-8k-tagged.wav']));
assert.deepEqual(tags,{samePcm:true,sampleRate:8000,channelCount:1,firstFileFrames:80,secondFileFrames:80,sharedFrames:80,changedSharedFrames:0,unpairedTailFrames:0,firstChangedFrame:null,channels:[{channel:'Mono',changedSamples:0,maxAbsoluteDelta:0,rmsDelta:0}]});
const edits=await json(await run(compare,['stereo-48k.wav','stereo-48k-alt.wav']));
assert.deepEqual(edits,{samePcm:false,sampleRate:48000,channelCount:2,firstFileFrames:480,secondFileFrames:500,sharedFrames:480,changedSharedFrames:1,unpairedTailFrames:20,firstChangedFrame:17,channels:[{channel:'Left',changedSamples:0,maxAbsoluteDelta:0,rmsDelta:0},{channel:'Right',changedSamples:1,maxAbsoluteDelta:300,rmsDelta:Math.sqrt(90000/480)}]});
const interview=await json(await run(speaker,['interview-labels.srt']));
assert.deepEqual(interview,{cueCount:3,labels:[{label:'HOST',cues:2,lines:2,firstCue:'1'},{label:'GUEST',cues:1,lines:1,firstCue:'2'}],unlabelledCueIds:['3'],multipleLabelCueIds:['2']});
const workshop=await json(await run(speaker,['workshop-labels.srt']));
assert.deepEqual(workshop,{cueCount:3,labels:[{label:'ÉDITRICE',cues:1,lines:2,firstCue:'5'},{label:'INTERPRÈTE',cues:1,lines:1,firstCue:'8'}],unlabelledCueIds:['12'],multipleLabelCueIds:[]});
for(const [name,expected] of [['interview-labels.srt',interview],['workshop-labels.srt',workshop]]){
 const consolidated=await json(await run('srt-file-check',[name]));
 assert.deepEqual(consolidated.checks.find(c=>c.key==='speaker-labels')?.report,expected);
 assert.equal(wavDeliveryCaptionGuides.find(g=>g.sampleAsset.endsWith('/'+name))?.tool,'srt-file-check');
}
await assert.rejects(()=>run(compare,['mono-8k.wav','stereo-48k.wav']),/same sample rate/);
await assert.rejects(()=>run(resample,['mono-8k.wav'],{rate:'1234'}),/valid output sample rate/);
await assert.rejects(()=>runFileTool(speaker,[new File(['1\n00:00:07,000 --> 00:00:04,000\nHOST: invalid'],'bad.srt')]),/valid numbered UTF-8 SRT/);
await assert.rejects(()=>runFileTool(speaker,[new File(['1\n00:00:02,000 --> 00:00:04,000\nHOST: hello\n\n1\n00:00:04,000 --> 00:00:05,000\nHOST: again'],'bad.srt')]),/unique SRT cue/);
for(const slug of [resample,compare,speaker]){
 assert.equal(wavDeliveryCaptionGuides.filter(g=>g.tool===(slug===speaker?'srt-file-check':slug)).length,2);
 assert.ok((await runFileTool(slug,getFileTool(slug).sample())).download.size);
}
console.log('PASS: six exact media-delivery guide fixtures, WAV PCM and speaker-label reports, invalid cases, and Try sample.');
