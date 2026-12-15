import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {decodeWav} from '../lib/wav-audio.ts';
import {getFileTool,runFileTool} from '../lib/file-tools.ts';
import {cueNumberIntegrity,punchIn,quantizeSamples} from '../lib/media-correction-b14.ts';

const local=(name)=>new File([readFileSync('public/samples/media-correction/'+name)],name);
const outWav=async(slug,names,values)=>decodeWav(await (await runFileTool(slug,names.map(local),values)).download.arrayBuffer());
const punch='wav-punch-in-replace',quantize='wav-sample-quantizer',audit='srt-cue-number-integrity';
const mono=await outWav(punch,['dialogue-base.wav','dialogue-take.wav'],{frame:'2'});
assert.deepEqual([mono.rate,mono.channels,...mono.samples],[8000,1,1,2,30,40,5,6]);
const stereo=await outWav(punch,['room-base.wav','room-take.wav'],{frame:'1'});
assert.deepEqual([stereo.rate,stereo.channels,...stereo.samples],[8000,2,30,40,101,201,102,202]);
assert.throws(()=>punchIn(stereo,mono,0),/same sample rate and channel count/);
assert.throws(()=>punchIn(mono,{...mono,rate:16000},0),/same sample rate/);
await assert.rejects(outWav(punch,['room-base.wav','room-take.wav'],{frame:'2'}),/fits? inside/);
const q3=await outWav(quantize,['mono-ramp.wav'],{bits:'3'});
assert.deepEqual([q3.rate,q3.channels,...q3.samples],[8000,1,-32768,-24576,0,0,8192,16384,24576]);
const q2=await outWav(quantize,['stereo-proof.wav'],{bits:'2'});
assert.deepEqual([q2.rate,q2.channels,...q2.samples],[8000,2,16384,-16384,16384,0,16384,16384,16384,16384]);
assert.throws(()=>quantizeSamples(q3,2.5),/integer target/);
assert.deepEqual(cueNumberIntegrity([{id:'1'},{id:'9999999999999999'}]).missingRanges,[{firstId:'2',lastId:'9999999999999998',count:'9999999999999997'}]);
for(const name of ['numbered-copy.srt','numbered-excerpt.srt']){
 const out=await runFileTool(audit,[local(name)]);
 const raw=await out.download.text();
 assert.ok(!raw.includes('Private read-through'));
 const report=JSON.parse(raw);
 const bundled=await runFileTool('srt-file-check',[local(name)]);
 assert.deepEqual(JSON.parse(await bundled.download.text()).checks.find(c=>c.key==='cue-numbers')?.report,report);
 assert.equal(report.cueCount,3);
 if(name==='numbered-copy.srt'){
  assert.deepEqual(report.duplicates,[{id:'1',rows:[1,3]}]);
  assert.deepEqual(report.missingRanges,[{firstId:'2',lastId:'3',count:'2'}]);
  assert.deepEqual(report.descendingPairs,[{previousRow:2,currentRow:3,previousId:'4',currentId:'1'}]);
 }else{
  assert.deepEqual(report.missingRanges,[{firstId:'9007199254740991',lastId:'9007199254740991',count:'1'}]);
  assert.equal(report.descendingPairs.length,0);
 }
}
for(const slug of [punch,quantize,audit])assert.ok((await runFileTool(slug,getFileTool(slug).sample())).download);
console.log('PASS: six exact media correction guide outputs, unsupported formats and bounded cue reports.');
