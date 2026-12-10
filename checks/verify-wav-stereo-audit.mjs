import assert from 'node:assert/strict';
import {auditStereoWav} from '../lib/wav-stereo-audit.ts';
import {stereoAuditGuides} from '../lib/wav-stereo-audit-guides.ts';
const report=samples=>auditStereoWav({rate:8000,channels:2,samples:Int16Array.from(samples)});
for(const {sample,intro,steps,note} of stereoAuditGuides){
 const output=report(sample.samples);
 assert.equal(output.correlation,sample.correlation);
 assert.equal(output.foldState,sample.foldState);
 if(sample.monoChangeDb===null)assert.equal(output.monoChangeDb,null);
 else assert(Math.abs(output.monoChangeDb-sample.monoChangeDb)<1e-12);
 assert([intro,...steps,note].join(' ').split(/\s+/u).length>=300);
}
const same=report([4096,4096,-4096,-4096]);
assert.equal(same.correlation,1);assert.equal(same.monoChangeDb,0);
const dc=report([4,4,4,4]);assert.equal(dc.correlation,null);assert.equal(dc.foldState,'measured');
assert.equal(report([0,0,0,0]).foldState,'silent-source');
assert.throws(()=>auditStereoWav({rate:8000,channels:1,samples:Int16Array.of(0,0)}),/stereo PCM16/);
console.log('PASS: distinct stereo and mono compatibility outcomes, independent RMS/correlation fixtures and two substantive guides.');
