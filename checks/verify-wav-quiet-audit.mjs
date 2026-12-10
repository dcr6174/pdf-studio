import assert from 'node:assert/strict';
import {auditWavQuiet,quietAuditMaxBytes} from '../lib/wav-quiet-audit.ts';
import {decodeWav,encodeWav} from '../lib/wav-audio.ts';
import {quietAuditGuides} from '../lib/wav-quiet-audit-guides.ts';

for(const {sample} of quietAuditGuides){
 const vectors=sample.runs.flatMap(([count,...codes])=>Array.from({length:count},()=>codes).flat());
 const audio=decodeWav(encodeWav({rate:sample.rate,channels:sample.channels,samples:Int16Array.from(vectors)}));
 const inputBefore=audio.samples.slice();
 const r=auditWavQuiet(audio,sample.thresholdDbfs,sample.minimumMs);
 assert.deepEqual(r.ranges.map(x=>[x.startFrame,x.endFrameExclusive]),sample.expected);
 assert.equal(r.totalInternalQuietFrames,sample.expected.reduce((sum,[start,end])=>sum+end-start,0));
 assert.equal(r.maximumQuietCode,sample.channels===1?184:327);
 if(sample.channels===1){
  assert.equal(r.excludedLeadingFrames,2400);assert.equal(r.excludedTrailingFrames,2400);
  assert.equal(auditWavQuiet(audio,-45,900).ranges.length,0);
 }else{
  assert.equal(r.excludedLeadingFrames,0);assert.equal(r.excludedTrailingFrames,0);
  assert.equal(auditWavQuiet(audio,-50,200).ranges.length,0);
 }
 assert.deepEqual(audio.samples,inputBefore);
}
const check=(pcm,threshold=-90,minimum=100,rate=8000)=>auditWavQuiet({rate,channels:1,samples:Int16Array.from(pcm)},threshold,minimum);
assert.equal(check(new Array(801).fill(0)).allFramesQuiet,true);
assert.equal(check(new Array(801).fill(0)).excludedLeadingFrames,801);
assert.equal(check(new Array(801).fill(-32768)).allFramesQuiet,false);
assert.equal(check([2,...Array.from({length:800},()=>1),-2]).ranges[0].durationFrames,800);
assert.equal(check([2,...Array.from({length:799},()=>1),-2]).ranges.length,0);
assert.equal(check([2,...Array.from({length:400},()=>1),-2,...Array.from({length:400},()=>1),2]).ranges.length,0);
assert.equal(check([2,...Array(800).fill(0),2],-90,100,8001).ranges.length,0);
assert.equal(check([2,...Array(801).fill(0),2],-90,100,8001).minimumFrames,801);
assert.throws(()=>check([0],-91),/threshold/);
assert.throws(()=>check([0],-55.4),/threshold/);
assert.throws(()=>check([0],-50,99),/minimum/);
assert.throws(()=>check(new Int16Array(quietAuditMaxBytes/2+1)),/16 MiB/);
console.log('PASS: internal WAV quiet detection, inclusive PCM cutoffs and exclusive end frame, stereo conjunction, input limits and both guide fixtures.');
