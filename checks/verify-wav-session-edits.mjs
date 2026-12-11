import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import JSZip from 'jszip';
import {runFileTool,getFileTool} from '../lib/file-tools.ts';
import {decodeWav} from '../lib/wav-audio.ts';
const file=async name=>new File([await readFile(new URL('../public/samples/wav-session/'+name+'.wav',import.meta.url))],name+'.wav');
const wav=async blob=>decodeWav(await blob.arrayBuffer());
const bed=await file('bed'),cue=await file('cue'),stereo=await file('stereo'),stereoCue=await file('stereo-cue');
for(const [base,over,offset,volume,expected,clipped] of [[bed,cue,100,50,2800,false],[stereo,stereoCue,300,100,5200,true]]){
 const r=await runFileTool('wav-overlay-mixer',[base,over],{offset:String(offset),volume:String(volume)});
 const a=await wav(base),b=await wav(over),out=await wav(r.download);
 assert.equal(out.rate,a.rate);
 assert.equal(out.channels,a.channels);
 assert.equal(out.samples.length/a.channels,expected);
 let clips=0;
 const shifted=offset*8*a.channels;
 for(let i=0;i<out.samples.length;i++){
  let n=(a.samples[i]??0)+Math.floor((b.samples[i-shifted]??0)*volume/100+0.5);
  if(n>32767||n< -32768)clips++;
  n=Math.max(-32768,Math.min(32767,n));assert.equal(out.samples[i],n);
 }
 assert.equal(clips>0,clipped);
 assert.ok(r.summary.endsWith(clips+' clipped sample(s).'));
}
for(const [f,ms] of [[bed,125],[stereo,40]]){
 const r=await runFileTool('wav-split-at-time',[f],{cut:String(ms)});
 const entries=await JSZip.loadAsync(await r.download.arrayBuffer(),{checkCRC32:true});
 assert.deepEqual(Object.keys(entries.files),['pdf-studio-part-01.wav','pdf-studio-part-02.wav']);
 const a=await wav(f),first=decodeWav(await entries.files['pdf-studio-part-01.wav'].async('arraybuffer')),second=decodeWav(await entries.files['pdf-studio-part-02.wav'].async('arraybuffer'));
 for(const part of [first,second])assert.deepEqual([part.rate,part.channels],[a.rate,a.channels]);
 const n=ms*8*a.channels;
 assert.deepEqual(first.samples,a.samples.slice(0,n));assert.deepEqual(second.samples,a.samples.slice(n));
}
for(const [f,start,end] of [[bed,100,200],[stereo,425,500]]){
 const r=await runFileTool('wav-mute-interval',[f],{start:String(start),end:String(end)});
 const a=await wav(f),out=await wav(r.download);
 assert.equal(a.samples.length,out.samples.length);
 assert.deepEqual([out.rate,out.channels],[a.rate,a.channels]);
 for(let i=0;i<a.samples.length;i++)assert.equal(out.samples[i],i>=start*8*a.channels&&i<end*8*a.channels?0:a.samples[i]);
}
for(const slug of ['wav-split-at-time','wav-mute-interval','wav-overlay-mixer']){
 const model=getFileTool(slug);
 assert.ok((await runFileTool(slug,model.sample())).download.size>44);
 const partial=model.sample();partial[0]=new File(['invalid'],'bad.wav');
 await assert.rejects(()=>runFileTool(slug,partial),/nonempty PCM16 WAV/);
}
await assert.rejects(()=>runFileTool('wav-overlay-mixer',[bed,stereo]),/same sample rate and channel count/);
await assert.rejects(()=>runFileTool('wav-overlay-mixer',[bed,cue],{offset:'350'}),/before the base/);
await assert.rejects(()=>runFileTool('wav-mute-interval',[bed],{start:'100',end:'99'}),/increasing/);
await assert.rejects(()=>runFileTool('wav-split-at-time',[bed],{cut:'350'}),/strictly inside/);
console.log('PASS: six guide edits, repacketized exact PCM, overlap clipping, stereo geometry, ZIP integrity, invalid input and demo fixtures.');
