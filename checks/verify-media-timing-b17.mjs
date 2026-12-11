import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runFileTool} from '../lib/file-tools.ts';
import {auditFlatlines,snapSrtGrid} from '../lib/media-timing-b17.ts';
import {mediaTimingB17Guides as guides} from '../lib/media-timing-b17-guides.ts';

const file=i=>{const p=guides[i].sampleAsset;return new File([readFileSync(new URL('../public'+p,import.meta.url))],p.split('/').at(-1));};
const wav=async(i,rateHz,channels,frames,runs)=>{
 const r=await runFileTool(guides[i].tool,[file(i)],{minimum:'3'});
 const report=JSON.parse(await r.download.text());
 assert.deepEqual(report,{rateHz,channels,frames,minimumFrames:3,totalRuns:runs.length,omittedRuns:0,runs:runs.map(([channel,startFrame,endFrameExclusive,sampleValue])=>({channel,startFrame,endFrameExclusive,frameCount:endFrameExclusive-startFrame,sampleValue}))});
};
await wav(0,8000,1,12,[[1,3,6,802],[1,8,12,-7]]);
await wav(1,16000,2,6,[[1,0,3,12],[2,1,4,-33]]);
const srt=async(i,v,expected)=>{
 const r=await runFileTool(guides[i].tool,[file(i)],v);
 assert.equal(await r.download.text(),expected);
 return r;
};
await srt(2,{fps:'25'},'7\n00:00:00,000 --> 00:00:00,120\nVoice enters\n\n21\n00:00:00,160 --> 00:00:00,240\nSlide advances\n');
assert.match((await srt(3,{fps:'24'},'009\n00:00:02,003 --> 00:00:02,009\n<i>Knock</i>\n\n12\n00:00:02,000 --> 00:00:02,083\nతెలుగు\n')).summary,/1 short cue/);
await srt(4,{},'2\n00:00:01,000 --> 00:00:02,000\nOpen the door\n\n8\n00:00:04,000 --> 00:00:05,000\nLater block\n');
await srt(5,{},'003\n00:00:04,100 --> 00:00:05,090\n<i>Ready?</i>\n\n004\n00:00:05,090 --> 00:00:06,000\n<i>Ready?</i>\n\n007\n00:00:04,100 --> 00:00:05,090\nReady?\n');
const lengthy=new Int16Array(7500);
for(let i=0;i<lengthy.length;i++)lengthy[i]=Math.floor(i/3)%2?3:4;
const capped=auditFlatlines({channels:1,rate:8000,samples:lengthy},3);
assert.equal(capped.runs.length,2000);assert.equal(capped.omittedRuns,500);
assert.throws(()=>auditFlatlines({channels:1,rate:8000,samples:lengthy},1),/minimum/);
assert.throws(()=>snapSrtGrid([],23.976),/whole-number/);
assert.equal(snapSrtGrid([{start:35999999000,end:35999999999,text:'Upper bound'}],25).rows[0].end,35999999960);
for(const i of [0,2,4])await assert.rejects(runFileTool(guides[i].tool,[new File(['broken'],'bad')],{minimum:'3',fps:'25'}));
console.log('PASS batch17 media: six exact guide fixtures, limits, malformed inputs');
