import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {alignNamedCue,estimateWavPitch,timedWordsVtt} from '../lib/media-b38.ts';
import {mediaB38Sample} from '../lib/media-b38-samples.ts';
import {decodeWav,encodeWav} from '../lib/wav-audio.ts';
const folder=process.env.B38_MEDIA_ORACLE;
if(folder)await mkdir(folder,{recursive:true});
if(process.env.B38_MEDIA_GENERATE==='1')await mkdir(new URL('../public/samples/media-b38/',import.meta.url),{recursive:true});
for(const kind of ['align','trim','caption','bilingual','a','c']){
 const f=mediaB38Sample(kind),a=await f[0].arrayBuffer(),b=f[1]&&await f[1].arrayBuffer();
 if(process.env.B38_MEDIA_GENERATE==='1')for(const x of f)await writeFile(new URL('../public/samples/media-b38/'+x.name,import.meta.url),new Uint8Array(await x.arrayBuffer()));
 if(kind==='align'||kind==='trim'){
  const positive=kind==='align',r=alignNamedCue(a,b,positive?'':'Beat'),decoded=decodeWav(b);
  assert.equal(r.offset,positive?600:-1000);
  assert.equal(r.trimmed,positive?200:1000);assert.equal(r.padded,positive?600:0);
  assert.equal(r.anchor,positive?1200:2000);
  const shift=positive?600:-1000,ch=decoded.channels;
  for(let p=0;p<r.audio.samples.length;p++){
   const ix=p-shift*ch;assert.equal(r.audio.samples[p],decoded.samples[ix]??0);
  }
  assert.throws(()=>alignNamedCue(a,b,'missing'),/cue label/);
  if(!positive)assert.throws(()=>alignNamedCue(a,b,''),/cue label/);
  if(folder)await writeFile(folder+'/'+kind+'.wav',new Uint8Array(encodeWav(r.audio)));
 }else if(kind==='caption'||kind==='bilingual'){
  const csv=await f[0].text(),r=timedWordsVtt(csv);
  if(kind==='caption'){
   assert.equal(r.text,'WEBVTT\n\n00:00:00.200 --> 00:00:01.750\nSet <00:00:00.680>the <00:00:01.110>pace.\n');
   assert.throws(()=>timedWordsVtt(csv.replace(',680,',',1750,')),/increase strictly/);
  }else{
   assert.equal(r.text,'WEBVTT\n\n00:00:00.000 --> 00:00:01.600\nతెలుగు <00:00:00.700>A&amp;B\n\n00:00:01.900 --> 00:00:03.400\nLook, <00:00:02.250>&lt;left&gt; <00:00:02.700>now.\n');
   assert.throws(()=>timedWordsVtt(csv.replaceAll('1900','1000')),/overlapping/);
  }
  if(folder)await writeFile(folder+'/'+kind+'.vtt',r.text);
 }else{
  const r=estimateWavPitch(decodeWav(a));
  assert.equal(r.note,kind==='a'?'A4':'C4');
  assert(Math.abs(r.frequencyHz-(kind==='a'?440:266))<1);
  assert(Math.abs(r.centsFromNearest-(kind==='a'?0:29))<2);
  if(folder)await writeFile(folder+'/'+kind+'.json',JSON.stringify(r));
 }
}
assert.throws(()=>estimateWavPitch({rate:16000,channels:1,samples:new Int16Array(16000)}),/quiet/);
assert.throws(()=>estimateWavPitch({rate:16000,channels:1,samples:Int16Array.from({length:16000},(_,i)=>Math.round(Math.sin(2*Math.PI*i*(i<8000?440:550)/16000)*10000))}),/varies/);
console.log('PASS B38 media six native examples and invalid-input checks');
