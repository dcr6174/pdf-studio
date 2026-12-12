import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import JSZip from 'jszip';
import {decodeWav} from '../lib/wav-audio.ts';
import {removeMp3AttachedPictures,sliceWavAtCues,mergeSrtComplementary} from '../lib/media-b29.ts';
import {fileTools} from '../lib/file-tools.ts';
const cases=JSON.parse(readFileSync(new URL('./media-b29-cases.json',import.meta.url),'utf8'));
const input=n=>readFileSync(new URL('../public/samples/media-b29/'+n,import.meta.url));
const selected=n=>fileTools.find(x=>x.slug===n);
const array=b=>Uint8Array.from(b).buffer;
function tags(b){
 const size=[...b.slice(6,10)].reduce((n,d)=>n*128+d,0),stop=10+size,out=[];
 for(let p=10;p<stop&&b[p];){
  const frame=b.subarray(p,p+10),kind=frame.subarray(0,4).toString('ascii');
  const len=b[3]===3?frame.readUInt32BE(4):[...frame.subarray(4,8)].reduce((n,d)=>n*128+d,0);
  out.push([kind,b.subarray(p,p+10+len)]);p+=10+len;
 }
 return {out,tail:b.subarray(stop)};
}
for(const c of cases){
 const tool=selected(c.tool);assert.ok(tool);
 const result=await tool.run(c.assets.map(n=>new File([input(n)],n)),{});
 const saved=Buffer.from(await result.download.arrayBuffer());
 if(c.clips){
  const raw=decodeWav(array(input(c.assets[0]))),z=await JSZip.loadAsync(saved,{checkCRC32:true});
  assert.deepEqual(Object.keys(z.files),c.clips.map(x=>x[0]));
  const collected=[];
  for(const [name,a,b] of c.clips){
   const x=decodeWav(await z.file(name).async('arraybuffer'));
   assert.equal(x.rate,raw.rate);assert.equal(x.channels,raw.channels);
   assert.deepEqual(x.samples,raw.samples.subarray(a*raw.channels,b*raw.channels));collected.push(...x.samples);
  }
  assert.deepEqual(collected,[...raw.samples]);
 }else if(c.kept){
  const before=tags(input(c.assets[0])),after=tags(saved);
  assert.deepEqual(after.out.map(x=>x[0]),c.kept);
  assert.deepEqual(after.out,before.out.filter(x=>x[0]!=='APIC'));
  assert.deepEqual(after.tail,before.tail);assert.ok(result.summary.includes(c.removed+' attached picture'));
  await assert.rejects(removeMp3AttachedPictures(result.download),/No attached-picture/);
 }else{
  assert.equal(saved.toString(),c.cues.map(([a,b,t],i)=>i+1+'\n'+a+' --> '+b+'\n'+t).join('\n\n')+'\n');
  assert.ok(result.summary.includes(c.touches+' touching'));
 }
 assert.ok((await tool.run(tool.sample(),{})).download.size>0);
}
const audio=input('voice-chapters.wav'),start=audio.indexOf('cue ');
const corrupt=Buffer.from(audio);corrupt.writeUInt32LE(0,start+12+24+20);
assert.throws(()=>sliceWavAtCues(array(corrupt)),/share a frame/);
const past=Buffer.from(audio);past.writeUInt32LE(800,start+12+20);
assert.throws(()=>sliceWavAtCues(array(past)),/single WAV data/);
assert.throws(()=>sliceWavAtCues(array(Buffer.concat([audio,Buffer.from([0])]))),/trailing/);
const mp3=input('audio-review.mp3'),prefix=10+[...mp3.subarray(6,10)].reduce((n,x)=>n*128+x,0);
const flags=Buffer.from(mp3);flags[5]=0x40;
await assert.rejects(removeMp3AttachedPictures(new Blob([flags])),/leading plain/);
await assert.rejects(removeMp3AttachedPictures(new Blob([mp3.subarray(0,prefix+4)])),/complete MPEG Layer III/);
const wrong=Buffer.from(mp3);wrong[9]=0xff;
await assert.rejects(removeMp3AttachedPictures(new Blob([wrong])),/Malformed ID3 size/);
const one={start:0,end:1000,text:'one'},overlap={start:800,end:2000,text:'two'};
assert.throws(()=>mergeSrtComplementary([one],[overlap]),/cue 1 overlaps track B cue 1 by 200 ms/);
assert.throws(()=>mergeSrtComplementary([one,overlap],[{start:3000,end:4000,text:'three'}]),/before its preceding cue ends/);
console.log('Batch 29 media: six exact output fixtures, samples and rejection vectors passed.');
