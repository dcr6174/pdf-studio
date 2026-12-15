import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {getFileTool,runFileTool} from '../lib/file-tools.ts';
import {audioFileCheck} from '../lib/audio-file-check.ts';
import {mediaPreflightGuides} from '../lib/media-preflight-guides.ts';

const bias='wav-dc-bias-report',matrix='wav-mid-side-matrix',wrap='srt-line-wrap';
const fixture=async name=>new File([await readFile(new URL('../public/samples/media-preflight/'+name,import.meta.url))],name);
const run=async (slug,name,values)=>runFileTool(slug,[await fixture(name)],values);
const json=async result=>JSON.parse(await result.download.text());
for (const [name,expected] of [
 ['voice-center.wav',{sampleRate:8000,frames:4,stats:[{channel:'Mono',mean:0,percentFullScale:0}]}],
 ['stereo-interface.wav',{sampleRate:16000,frames:4,stats:[{channel:'Left',mean:8192,percentFullScale:25},{channel:'Right',mean:-4096,percentFullScale:-12.5}]}],
]){
 assert.deepEqual(await json(await run(bias,name)),expected);
 const consolidated=audioFileCheck(await (await fixture(name)).arrayBuffer());
 const section=consolidated.sections.find(({key})=>key==='dc-bias');
 assert.deepEqual(section?.report,expected);
 const guide=mediaPreflightGuides.find(({sampleAsset})=>sampleAsset.endsWith('/'+name));
 assert.equal(guide?.tool,'audio-inspector');
}

for(const [name,direction,counts,expected] of [
 ['stereo-room.wav','Left/right → Mid/side','2 rounded · 0 clipped',[4000,2000,1000,0,-4000,-2000,1001,1]],
 ['matrix-capture.wav','Mid/side → Left/right','0 rounded · 1 clipped',[6500,3500,-3500,-6500,32767,16000,-250,250]],
]){
 const result=await run(matrix,name,{direction});
 assert.ok(result.summary.includes(counts));
 assert.equal(result.download.type,'audio/wav');
 const v=new DataView(await result.download.arrayBuffer());
 assert.equal(v.byteLength,60);
 assert.equal(v.getUint16(22,true),2);
 assert.equal(v.getUint32(24,true),16000);
 assert.deepEqual(expected.map((_,i)=>v.getInt16(44+i*2,true)),expected);
}

const interview=await run(wrap,'interview.srt',{limit:'24'}),bilingual=await run(wrap,'bilingual.srt',{limit:'13'});
assert.match(interview.summary,/1 cue\(s\) wrapped · 1 cue\(s\) left as written.* · 0 cue/);
assert.equal(await interview.download.text(),'003\n00:00:01,080 --> 00:00:04,123\nWait near the station\nuntil the lights switch\noff.\n\n010\n00:00:04,300 --> 00:00:07,400\n- We can wait.\n- It is getting dark.\n');
assert.match(bilingual.summary,/2 cue\(s\) wrapped · 1 cue\(s\) left as written.* · 1 cue/);
assert.equal(await bilingual.download.text(),'11\n00:00:00,250 --> 00:00:02,500\nCafé 👩🏽‍💻 notes\nmade simple.\n\n12\n00:00:03,000 --> 00:00:03,900\n<i>Music continues under the dialogue.</i>\n\n15\n00:00:07,000 --> 00:00:09,000\nMeet at\nAntidisestablishmentarianism\ntoday.\n');
await assert.rejects(()=>run(matrix,'voice-center.wav'),/Choose a stereo WAV/);
await assert.rejects(()=>run(wrap,'interview.srt',{limit:'9'}),/10/);
await assert.rejects(()=>runFileTool(wrap,[new File(['WEBVTT\n'],'bad.srt')]),/valid numbered UTF-8 SRT/);
await assert.rejects(()=>runFileTool(bias,[new File([new Uint8Array(4*1024*1024+1)],'too-big.wav')]),/4 MiB/);
for(const slug of [bias,matrix,wrap]){
 assert.equal(mediaPreflightGuides.filter(guide=>guide.tool===(slug===bias?'audio-inspector':slug)).length,2);
 assert.ok((await runFileTool(slug,getFileTool(slug).sample())).download.size);
}
console.log('PASS: six media preflight examples, signed-bias reports, exact matrix PCM, safe wrapping and rejected inputs.');
