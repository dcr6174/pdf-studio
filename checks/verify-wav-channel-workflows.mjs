import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runFileTool, getFileTool} from '../lib/file-tools.ts';
import {wavChannelGuides} from '../lib/wav-channel-guides.ts';

const wav=async name=>new File([await readFile(new URL('../public/samples/wav-channel-workflows/'+name+'.wav',import.meta.url))],name+'.wav');
const decode=(buf)=>{
 const v=new DataView(buf),tag=i=>String.fromCharCode(...new Uint8Array(buf,i,4));
 assert.equal(tag(0),'RIFF'); assert.equal(tag(8),'WAVE'); assert.equal(tag(36),'data');
 assert.equal(v.getUint32(4,true)+8,buf.byteLength);
 assert.equal(v.getUint16(20,true),1); assert.equal(v.getUint16(34,true),16);
 assert.equal(v.getUint32(40,true)+44,buf.byteLength);
 const channels=v.getUint16(22,true);
 const frames=Array.from({length:(buf.byteLength-44)/channels/2},(_,i)=>Array.from({length:channels},(_,c)=>v.getInt16(44+(i*channels+c)*2,true)));
 return {channels,rate:v.getUint32(24,true),frames};
};
const pair='wav-stereo-pair-builder',delay='wav-channel-delay',quiet='wav-quiet-block-attenuator';
const load=async (tool,names,options={})=>{
 const result=await runFileTool(tool,await Promise.all(names.map(wav)),options);
 assert.equal(result.download.type,'audio/wav');
 assert.match(result.filename,/^pdf-studio-wav-.*\.wav$/);
 return {...decode(await result.download.arrayBuffer()),summary:result.summary};
};
assert.deepEqual((await load(pair,['mic-left','mic-right'])).frames,Array.from({length:160},(_,i)=>[80*i-6400,3200-40*i]));
const padded=await load(pair,['short-stem','long-stem']);
assert.equal(padded.rate,8000); assert.equal(padded.channels,2); assert.match(padded.summary,/80 frame\(s\) of silence/);
assert.deepEqual(padded.frames,Array.from({length:240},(_,i)=>[i<160?(i%2?-2000:2000):0,i%2?-6000:6000]));
const aligned=await load(delay,['marker-stereo'],{channel:'Left',frames:'3'});
assert.deepEqual(aligned.frames,Array.from({length:80},(_,i)=>i===9?[20000,20000]:[0,0]));
const shifted=await load(delay,['right-cue'],{channel:'Right',frames:'20'});
assert.deepEqual(shifted.frames,Array.from({length:100},(_,i)=>i===35?[10000,-12000]:[0,0]));
const mono=await load(quiet,['quiet-bed'],{threshold:'-30',window:'20',reduction:'12'});
assert.match(mono.summary,/1 quiet block\(s\).*160 of 320/);
assert.deepEqual(mono.frames,Array.from({length:320},(_,i)=>[(i%2?1:-1)*(i<160?75:12000)]));
const linked=await load(quiet,['linked-stereo'],{threshold:'-30',window:'10',reduction:'6'});
assert.match(linked.summary,/1 quiet block\(s\).*50 of 130/);
assert.deepEqual(linked.frames,Array.from({length:130},(_,i)=>i<80?[400,3000]:[200,301]));
const left=await wav('mic-left'), two=await wav('marker-stereo');
await assert.rejects(()=>runFileTool(pair,[left,two]),/two mono/);
await assert.rejects(()=>runFileTool(delay,[left]),/stereo WAV/);
await assert.rejects(()=>runFileTool(delay,[two],{frames:'80'}),/shorter/);
await assert.rejects(()=>runFileTool(quiet,[new File(['not WAV'],'wrong.wav')]),/PCM16 WAV/);
for(const tool of [pair,delay,quiet]){
 assert.equal(wavChannelGuides.filter(g=>g.tool===tool).length,2);
 assert.ok((await runFileTool(tool,getFileTool(tool).sample())).download.size>44);
}
await Promise.all(wavChannelGuides.flatMap(g=>[g.sampleAsset,g.sampleAsset2].filter(Boolean).map(path=>readFile(new URL('../public'+path,import.meta.url)))));
console.log('PASS: WAV channel workflows, exact PCM across six guides, invalid inputs and Try sample.');
