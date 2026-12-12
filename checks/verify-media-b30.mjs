import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getFileTool,runFileTool,defaultFileValues} from '../lib/file-tools.ts';
import {assDialogueToSrt,decodeG711Wav,setBroadcastWavReference} from '../lib/media-b30.ts';
import {mediaB30Guides} from '../lib/media-b30-guides.ts';

const cases=JSON.parse(readFileSync(new URL('./media-b30-cases.json',import.meta.url),'utf8'));
const fixtures=new URL('../public/samples/media-b30/',import.meta.url);
const allSamples=new Map();
for(const c of cases){
 const guide=mediaB30Guides.find(g=>g.slug===c.slug&&g.tool===c.tool);
 assert.ok(guide?.sampleAsset.endsWith('/'+c.asset));
 const raw=readFileSync(new URL(c.asset,fixtures));
 allSamples.set(c.asset,raw);
 const spec=getFileTool(c.tool), opts=defaultFileValues(spec);
 const {download,filename}=await runFileTool(c.tool,[new File([raw],c.asset)],c.time?{...opts,time:c.time}:opts);
 assert.ok((filename??'').startsWith('pdf-studio-')&&download);
 const bytes=Buffer.from(await download.arrayBuffer());
 if(c.cues){
  const expected=c.cues.map(([start,end,line],i)=>i+1+'\n'+start+' --> '+end+'\n'+line).join('\n\n')+'\n';
  assert.equal(bytes.toString('utf8'),expected);
 }else if(c.samples){
  assert.equal(bytes.readUInt16LE(20),1);assert.equal(bytes.readUInt16LE(22),c.channels);
  assert.equal(bytes.readUInt32LE(24),c.rate);assert.equal(bytes.readUInt16LE(34),16);
  assert.deepEqual(Array.from({length:(bytes.length-44)/2},(_,i)=>bytes.readInt16LE(44+2*i)),c.samples);
 }else{
  const refOffset=raw.indexOf('bext')+8+338;
  assert.equal(raw.readBigUInt64LE(refOffset),BigInt(c.old));
  const want=Buffer.from(raw);want.writeBigUInt64LE(BigInt(c.reference),refOffset);
  assert.deepEqual(Buffer.from(setBroadcastWavReference(raw,c.time).output),want);
  assert.deepEqual(bytes,want);
 }
 const sample=await runFileTool(c.tool,spec.sample(),opts);
 assert.ok(sample.download?.size>0);
}
const sample=allSamples.get('desk-phone-alaw.wav'),bwf=allSamples.get('morning-slate.wav');
assert.throws(()=>decodeG711Wav(sample.subarray(0,-1)),/RIFF/);
assert.throws(()=>decodeG711Wav(bwf),/G\.711/);
assert.throws(()=>setBroadcastWavReference(sample,'00:00:04'),/PCM16/);
assert.throws(()=>setBroadcastWavReference(bwf,'24:00:00'),/23:59:59/);
assert.throws(()=>setBroadcastWavReference(bwf,'00:00:01.0001'),/23:59:59/);
const invalidAss=String.raw`[Events]
Format: Start, End, Text
Dialogue: 0:00:00.00,0:00:01.20,{\p1}m 0 0 l 1 1`;
assert.throws(()=>assDialogueToSrt(invalidAss),/drawings/);
assert.throws(()=>assDialogueToSrt(invalidAss.replace('{\\p1}m 0 0 l 1 1','<img src=x>')),/markup/);
assert.equal(assDialogueToSrt(allSamples.get('bilingual-museum.ass').toString('utf8').replaceAll('\n','\r\n')).cues,2);
const ass='[Events]\nFormat: Start, End, Text\nDialogue: 0:00:01.00,0:00:02.20,First\n';
assert.throws(()=>assDialogueToSrt(ass+'Dialogue: 0:00:01.99,0:00:03.00,Overlap'),/non-overlapping/);
assert.throws(()=>assDialogueToSrt(ass+'Dialogue: 0:00:02.20,0:00:03.00,'+'x'.repeat(256*1024)),/256 KiB/);
console.log('B30 media: 6 independent guide outcomes, supported samples and fail-closed checks passed');
