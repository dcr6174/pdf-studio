import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {decodeWav} from '../lib/wav-audio.ts';
import {bridgeGap,duplicateMono,renumberSrt} from '../lib/media-repair-b16.ts';
import {runFileTool} from '../lib/file-tools.ts';
import {mediaRepairB16Guides as guides} from '../lib/media-repair-b16-guides.ts';

const dual='wav-mono-to-dual-mono',bridge='wav-interpolate-gap',renumber='srt-renumber-cues';
const file=i=>{const p=guides[i].sampleAsset;return new File([readFileSync(new URL('../public'+p,import.meta.url))],p.split('/').at(-1));};
const wav=async(slug,i,v,rate,channels,samples)=>{
 const r=await runFileTool(slug,[file(i)],v);
 const a=decodeWav(await r.download.arrayBuffer());
 assert.equal(a.rate,rate);assert.equal(a.channels,channels);assert.deepEqual([...a.samples],samples);
};
await wav(dual,0,{},8000,2,[-32768,-32768,0,0,32767,32767]);
await wav(dual,1,{},16000,2,[12,12,-12,-12,100,100,-100,-100]);
await wav(bridge,2,{start:'1',count:'2'},8000,1,[100,300,500,700,1100]);
await wav(bridge,3,{start:'1',count:'1'},8000,2,[-120,600,0,200,120,-200,300,-900]);
const caption=async(i,first,expected)=>{
 const r=await runFileTool(renumber,[file(i)],{first});
 assert.equal(await r.download.text(),expected);
};
await caption(4,'1','1\n00:00:03,000 --> 00:00:04,000\n<i>Late cue</i>\n\n2\n00:00:01,000 --> 00:00:02,000\nEarly cue\n\n3\n00:00:05,100 --> 00:00:06,000\nThird cue\n');
await caption(5,'118','118\n00:00:01,000 --> 00:00:02,250\nతెలుగు\n\n119\n00:00:02,000 --> 00:00:03,000\nEnglish\n');
const audio={rate:8000,channels:1,samples:new Int16Array([1,0,2])};
assert.throws(()=>bridgeGap(audio,0,1),/unchanged frame/);
assert.throws(()=>bridgeGap(audio,1,2),/unchanged frame/);
assert.throws(()=>bridgeGap({...audio,samples:new Int16Array(800)},1,401),/50 ms/);
assert.deepEqual([...bridgeGap(audio,1,1).samples],[1,2,2]);
assert.throws(()=>duplicateMono({...audio,samples:new Int16Array(1048566)}),/exceed/);
await assert.rejects(runFileTool(dual,[file(3)]),/mono PCM16/);
assert.throws(()=>renumberSrt([{id:'4'},{id:'5'}],999999),/999999/);
for(const tool of [dual,bridge,renumber])await assert.rejects(runFileTool(tool,[new File(['broken'],'bad')],{start:'1',count:'1',first:'1'}));
console.log('PASS batch16 media: six exact guide fixtures, limits and malformed inputs');
