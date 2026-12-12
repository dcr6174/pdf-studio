import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getFileTool} from '../lib/file-tools.ts';
import {decodeWav} from '../lib/wav-audio.ts';
import {lrcToSrt,midiNotesCsv,wavSamplerLoop} from '../lib/media-b32.ts';
const cases=JSON.parse(readFileSync(new URL('media-b32-cases.json',import.meta.url)));
const original=c=>readFileSync(new URL('../public/samples/media-b32/'+c.asset,import.meta.url));
const BAD=new File(['privatecaption32 invalid'],'private-b32-media.invalid');
for(const c of cases){
 const tool=getFileTool(c.tool), source=original(c);
 assert(tool);
 const result=await tool.run([new File([source],c.asset)],c.options);
 assert(result.download);
 if(c.frames){
  const buffer=await result.download.arrayBuffer(), raw=Buffer.from(buffer),p=source.length;
  assert.equal(raw.toString('ascii',p,p+4),'smpl');
  assert.equal(raw.readUInt32LE(4),raw.length-8);
  assert.deepEqual([raw.readUInt32LE(p+4),...Array.from({length:6},(_,i)=>raw.readUInt32LE(p+44+i*4))],[60,0,0,c.frames[0],c.frames[1],0,0]);
  assert.deepEqual(raw.subarray(8,p),source.subarray(8));
  assert.deepEqual(decodeWav(buffer),decodeWav(Uint8Array.from(source).buffer));
  assert.throws(()=>wavSamplerLoop(buffer,'1','2'),/already/u);
  assert.throws(()=>wavSamplerLoop(Uint8Array.from(source).buffer,'3','3'),/follow/u);
 }else assert.equal(await result.download.text(),c.expected);
 await assert.rejects(tool.run([BAD],c.options));
 const built=await tool.run(tool.sample(),Object.fromEntries((tool.fields??[]).map(x=>[x.id,x.initial])));
 assert(built.download?.size);
}
for(const value of ['[00:02]First\n[00:02]Duplicate','[offset:-250]\n[00:00.100]Too early','[00:02]Word <00:02.10>timing','[00:01]'])assert.throws(()=>lrcToSrt(value,'1500'));
function fakeMidi(body){const b=Buffer.alloc(22+body.length);b.write('MThd');b.writeUInt32BE(6,4);b.writeUInt16BE(1,10);b.writeUInt16BE(480,12);b.write('MTrk',14);b.writeUInt32BE(body.length,18);b.set(body,22);return Uint8Array.from(b).buffer;}
const eot=[0,255,47,0];
assert.throws(()=>midiNotesCsv(fakeMidi([0,60,64,...eot])),/Running status/u);
assert.throws(()=>midiNotesCsv(fakeMidi([0,144,60,80,0,60,80,...eot])),/Overlapping/u);
assert.throws(()=>midiNotesCsv(fakeMidi([0,255,81,3,0,0,0,...eot])),/positive/u);
assert.throws(()=>midiNotesCsv(fakeMidi([255,255,255,255,127,...eot])),/variable length/u);
assert.throws(()=>midiNotesCsv(fakeMidi([0,144,60,80,...eot])),/paired/u);
console.log('Six B32 media outputs, sample defaults and malformed/limit cases verified.');
