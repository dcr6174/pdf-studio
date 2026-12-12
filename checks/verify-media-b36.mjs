import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {decodeWav,encodeWav} from '../lib/wav-audio.ts';
import {gainCurve,replaceWithBeep,pseudonymizeSrt} from '../lib/media-b36.ts';
import {mediaB36Sample} from '../lib/media-b36-samples.ts';

const sample=name=>readFileSync(new URL('../public/samples/media-b36/'+name,import.meta.url));
const ab=b=>Uint8Array.from(b).buffer;
const wav=name=>decodeWav(ab(sample(name)));
const read=name=>new TextDecoder('utf-8',{ignoreBOM:true}).decode(sample(name));
const mono=wav('speech-gain-mono.wav'),stereo=wav('music-gain-stereo.wav');
let answer=gainCurve(mono,'0:100;250:50;500:50;750:100');
assert.equal(answer.frames,8000);assert.equal(answer.points,4);assert.equal(answer.clipped,0);
for(const [f,y] of [[0,10400],[1000,7800],[2000,5200],[3000,5200],[4000,5200],[5000,7800],[6000,10400],[7000,10400]])assert.equal(answer.audio.samples[f],y);
answer=gainCurve(stereo,'0:100;250:100;500:400;750:100');
assert.equal(answer.frames,16000);assert.equal(answer.audio.channels,2);
assert.deepEqual(Array.from(answer.audio.samples.slice(8000,8002)),[12000,10000]);
assert.deepEqual(Array.from(answer.audio.samples.slice(16000,16002)),[32767,32767]);
assert.ok(answer.audio.samples.includes(-32768));assert.ok(answer.clipped>0);
assert.equal(gainCurve(stereo,'0:100;250:100;500:200;750:100').clipped,0);
assert.equal(gainCurve(mono,'100:50;500:100').audio.samples[0],5200);
for(const params of ['','0:100','500:100;500:20','999:100;1001:50','0:401;10:50','0:1e2;10:12','0:100;'])assert.throws(()=>gainCurve(mono,params));
assert.throws(()=>gainCurve({...mono,rate:96000},'0:100;10:110'));
assert.throws(()=>gainCurve({...mono,samples:new Int16Array(240001)},'0:100;10:110'));

for(const [name,field,hz,spans] of [
 ['interview-excerpts.wav','100:300;650:900',880,[[800,2400],[5200,7200]]],
 ['stereo-review.wav','300:700',1000,[[4800,11200]]],
]){
 const original=wav(name),r=replaceWithBeep(original,field,hz),alt=replaceWithBeep({...original,samples:new Int16Array(original.samples.length).fill(-12345)},field,hz);
 const written=decodeWav(encodeWav(r.audio));
 assert.equal(r.replaced,spans.reduce((n,[a,b])=>n+b-a,0));
 assert.equal(r.frames,original.samples.length/original.channels);
 for(let f=0;f<r.frames;f++){
  const inside=spans.some(([a,b])=>f>=a&&f<b);
  for(let c=0;c<original.channels;c++){
   const i=f*original.channels+c;
   assert.equal(written.samples[i],inside?alt.audio.samples[i]:original.samples[i], 'only selected samples replaced');
  }
 }
 for(const [a,b] of spans){
  assert.equal(written.samples[a*original.channels],0);
  assert.equal(written.samples[(b-1)*original.channels],0);
  assert.ok(written.samples.subarray(a*original.channels,b*original.channels).some(x=>Math.abs(x)>8000));
 }
}
for(const arg of ['20:35','200:190','100:200;150:300','900:1001','100:214;100:300','100:1e3','0:30;'])assert.throws(()=>replaceWithBeep(mono,arg,880));
assert.throws(()=>replaceWithBeep(mono,'150:250',990));

const plain=read('session-transcript.srt'),other=read('bilingual-panel.srt').replaceAll('\n','\r\n');
const a=pseudonymizeSrt(plain),b=pseudonymizeSrt(other);
assert.deepEqual(a,{text:plain.replaceAll('MIRA:','Speaker 1:').replace('DEV:','Speaker 2:'),cues:3,labels:2,replaced:3});
assert.deepEqual(b,{text:other.replace('ÁNA :','Speaker 1 :').replace('ÁNA:','Speaker 1:').replace('HOST:','Speaker 2:'),cues:2,labels:2,replaced:3});
assert.equal(b.text.charCodeAt(0),0xfeff);assert.ok(b.text.includes(' X1:2 Y1:4\r\n - Speaker 1 : నమస్తే'));
for(const broken of [plain.replace('MIRA:', 'Speaker 1:'),plain.replace('00:00:01,100','00:81:01,100'),plain.replace('\n\n19','\n19'),plain.replace('MIRA:','మీరా:'),plain.replace('DEV:','Speaker 3:')]){
 if(broken.includes('మీరా'))assert.equal(pseudonymizeSrt(broken).replaced,2);
 else assert.throws(()=>pseudonymizeSrt(broken));
}
assert.throws(()=>pseudonymizeSrt('9\n00:00:01,000 --> 00:00:03,000\n<i>HOST: Hello</i>\n'));
assert.throws(()=>pseudonymizeSrt('1'.repeat(524289)));
for(const [demo,name] of [['gain','speech-gain-mono.wav'],['beep','interview-excerpts.wav'],['captions','session-transcript.srt']]){
 const [f]=mediaB36Sample(demo);assert.equal(f.name,name);assert.deepEqual(Buffer.from(await f.arrayBuffer()),sample(name));
}
console.log('PASS: three B36 media workflows, six fixture oracles, waveform clipping/outside preservation and SRT formatting/limits.');
