import assert from 'node:assert/strict';
import {auditWavPeaks} from '../lib/wav-peak-audit.ts';
import {peakAuditGuides} from '../lib/wav-peak-audit-guides.ts';
const stereo=auditWavPeaks({rate:8000,channels:2,samples:Int16Array.from([0,0,32767,-16384,32767,-32768,-32768,0,0,-32768])});
assert.equal(stereo.frames,5);
const [left,right]=stereo.channels;
assert.deepEqual([left.railSamples,left.railRuns,left.longestRunSamples,left.firstRailSeconds],[3,2,2,1/8000]);
assert.deepEqual([right.railSamples,right.railRuns,right.longestRunSamples,right.firstRailSeconds],[2,2,1,2/8000]);
assert.equal(right.peakDbfs,0);
assert(Math.abs(right.rmsDbfs-10*Math.log10(.45))<1e-12);
const silent=auditWavPeaks({rate:8000,channels:1,samples:new Int16Array(8)}).channels[0];
assert.deepEqual(silent,{channel:'Mono',peakDbfs:null,rmsDbfs:null,railSamples:0,railRuns:0,longestRunSamples:0,firstRailSeconds:null});
const positive=auditWavPeaks({rate:8000,channels:1,samples:Int16Array.of(32767)}).channels[0];
assert(positive.peakDbfs<0&&positive.peakDbfs>-.001);
assert.throws(()=>auditWavPeaks({rate:8000,channels:2,samples:new Int16Array(3)}),/supported PCM16/);
assert.equal(new Set(peakAuditGuides.map(g=>g.slug)).size,2);
for(const g of peakAuditGuides)assert([g.intro,...g.steps,g.note].join(' ').split(/\s+/u).length>=300,g.slug);
console.log('PASS: PCM16 sample peaks, RMS, rail run polarity, silence, invalid input and two distinct guides.');

for(const {sample} of peakAuditGuides){
 const r=auditWavPeaks({rate:sample.rate,channels:sample.channels,samples:Int16Array.from(sample.samples)});
 assert.deepEqual(r.channels.map(c=>c.railSamples),sample.rail);
 assert.deepEqual(r.channels.map(c=>c.firstRailSeconds),sample.first);
 assert.deepEqual(r.channels.map(c=>c.longestRunSamples),sample.longest);
 if(sample.channels===2)assert.equal(r.channels[1].peakDbfs.toFixed(2),'-6.02');
}
