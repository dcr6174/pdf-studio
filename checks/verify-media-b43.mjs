import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {compressWav,auditWavBitUse} from '../lib/media-b43.ts';
import {cleanSrtRollingPrefixes} from '../lib/srt-clip-and-copy.ts';
import {mediaB43Assets,mediaB43Sample,peakCompressorDemo} from '../lib/media-b43-samples.ts';

const asset=name=>readFileSync(new URL('../public/samples/media-b43/'+name,import.meta.url));
const settings={threshold:'-6',ratio:'2',attack:'0',release:'0'};
const demo=peakCompressorDemo()[0];
const demoInput=await demo.arrayBuffer();
const demoOutput=compressWav(demoInput,{...settings,attack:'5',release:'50'});
assert.equal(demo.name,'demo-volume-peaks.wav');
assert.equal(demoOutput.frames,32000);
assert.ok(demoOutput.changed>1000 && demoOutput.changed<demoOutput.frames);
assert.equal(demoOutput.buffer.byteLength,demoInput.byteLength);

const ff=(input,format,mux)=>execFileSync('ffmpeg',['-v','error','-f',format,'-i','pipe:0','-f',mux,'pipe:1'],{input});
const samples16=buffer=>Array.from({length:buffer.length/2},(_,i)=>buffer.readInt16LE(2*i));
for(const name of mediaB43Assets)assert.deepEqual(Buffer.from(await mediaB43Sample(name)[0].arrayBuffer()),asset(name));
for(const [file,release,wanted,changed] of [
 ['speech-peaks.wav','0',[1000,16000,22197,-22197,1000],2],
 ['stereo-recovery.wav','1',[22197,11098,-22197,-11098,6164,3082,6379,3190],4],
]){
 const raw=asset(file),input=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength);
 const r=compressWav(input,{...settings,release}),decoded=ff(Buffer.from(r.buffer),'wav','s16le');
 assert.deepEqual(samples16(decoded),wanted);assert.equal(r.changed,changed);
 assert.deepEqual([new DataView(r.buffer).getUint32(24,true),new DataView(r.buffer).getUint16(22,true)],[8000,release==='0'?1:2]);
 if(release==='1'){
  const snap=compressWav(input,settings);
  assert.deepEqual(samples16(ff(Buffer.from(snap.buffer),'wav','s16le')).slice(4),[8000,4000,8000,4000]);
  const smooth=compressWav(input,{...settings,attack:'1',release:'1'});
  assert.equal(samples16(ff(Buffer.from(smooth.buffer),'wav','s16le'))[0],29083);
 }
}
assert.throws(()=>compressWav(new ArrayBuffer(4),{...settings}),/nonempty/);
assert.throws(()=>compressWav(new ArrayBuffer(8*1024*1024+1),settings),/8 MiB/);
assert.throws(()=>compressWav(awaitNotNeeded(),{...settings,ratio:''}),/Ratio/);
function awaitNotNeeded(){const b=asset('speech-peaks.wav');return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);}
for(const [file,size,frames,channels] of [
 ['padded-mono24.wav',24,5,[8]],
 ['mixed-stereo16.wav',16,3,[2,null]],
]){
 const raw=asset(file);
 const input=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength);
 const r=auditWavBitUse(input), n=channels.length;
 const source=ff(raw,'wav',size===24?'s24le':'s16le');
 const sampleWords=size===24?Array.from({length:source.length/3},(_,i)=>source.readIntLE(i*3,3)):samples16(source);
 const trailing=channels.map((_,i)=>{
  const s=sampleWords.filter((__,j)=>j%n===i);
  return s.some(Boolean)?[...Array(size).keys()].find(bit=>s.some(x=>Math.abs(x)%2**(bit+1)!==0)):null;
 });
 assert.deepEqual(trailing,channels);
 assert.deepEqual(r,{storedBits:size,rate:8000,frames,channels:channels.map((bits,i)=>({channel:i+1,silent:bits===null,trailingZeroBits:bits}))});
 const bad=input.slice(0);new DataView(bad).setUint16(20,3,true);
 assert.throws(()=>auditWavBitUse(bad),/classic integer/);
 assert.throws(()=>auditWavBitUse(input.slice(0,-1)),/complete/);
}
for(const [file,wanted,changed] of [
 ['rolling-steps.srt',['Open','the panel','now'],2],
 ['gap-and-repeat.srt',['వినండి','మళ్లీ','వినండి మళ్లీ','వినండి మళ్లీ ఇప్పుడు'],1],
]){
 const raw=asset(file).toString();const r=cleanSrtRollingPrefixes(raw);
 assert.equal(r.changed,changed);
 assert.deepEqual(r.text.match(/^.* --> .*$/gm),raw.match(/^.* --> .*$/gm));
 const decoded=ff(Buffer.from(r.text),'srt','srt').toString().trim().split(/\n\n/).map(x=>x.split('\n').at(-1));
 assert.deepEqual(decoded,wanted);
}
const s=(first,second,start='00:00:01,000')=>'1\n00:00:00,000 --> 00:00:01,000\n'+first+'\n\n2\n'+start+' --> 00:00:02,000\n'+second+'\n';
for(const [a,b] of [['open','opened the door'],['Open','open this'],['open\nline','open line and more'],['<i>Open</i>','<i>Open</i> now'],['open','open']])assert.equal(cleanSrtRollingPrefixes(s(a,b)).changed,0);
assert.throws(()=>cleanSrtRollingPrefixes(s('open','open door','00:00:00,999')),/resolve overlaps/);
assert.throws(()=>cleanSrtRollingPrefixes('WEBVTT\n'),/numeric cue/);
console.log('PASS B43: six guide samples, exact PCM/bit masks/timestamp assertions, FFmpeg decodes and invalid inputs.');
