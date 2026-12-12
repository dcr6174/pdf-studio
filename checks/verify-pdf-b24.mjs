import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PDFDocument} from 'pdf-lib';
import * as audit from '../lib/pdf-resource-audits.ts';
import {pdfB24Guides as guides} from '../lib/pdf-b24-guides.ts';
const cases=JSON.parse(readFileSync('checks/pdf-b24-cases.json','utf8'));
assert.equal(new Set(guides.map(g=>g.tool)).size,3);
assert.equal(cases.length,6);
const fixture=guide=>readFileSync('public'+guide.sampleAsset);
for(const c of cases){
 const g=guides.find(g=>g.slug===c.slug);
 assert.ok(g?.expected);
 const report=audit[c.api](fixture(g));
 const {scope,...data}=report;
 assert.ok(scope);
 assert.deepEqual(data,c.expected,c.slug);
 assert.doesNotMatch(JSON.stringify(report),/PRIVATE_B24|example\.invalid/);
}
const empty=await PDFDocument.create();
empty.addPage([300,240]);
const classic=await empty.save({useObjectStreams:false,addDefaultPage:false,updateFieldAppearances:false});
assert.equal(audit.inspectPdfInitialView(classic).pageLayout,'Not declared');
assert.equal(audit.inspectPdfPageTransparencyGroups(classic).transparencyGroups,0);
assert.equal(audit.inspectPdfLinkActionTypes(classic).totalLinks,0);
const modern=await empty.save({useObjectStreams:true,addDefaultPage:false,updateFieldAppearances:false});
for(const kind of new Set(cases.map(c=>c.api))){
 assert.throws(()=>audit[kind](new Uint8Array()),/valid PDF header/);
 assert.throws(()=>audit[kind](new Uint8Array(8*1024*1024+1)),/8 MiB/);
 assert.throws(()=>audit[kind](modern),/Cross-reference streams are not supported/);
 const truncated=fixture(guides[0]).subarray(0,-10);
 assert.throws(()=>audit[kind](truncated),/unsupported or inconsistent/);
}
const unknown=Buffer.from(fixture(guides[0]).toString('latin1').replace('/TwoPageLeft','/PRIVATE_B24'),'latin1');
assert.equal(audit.inspectPdfInitialView(unknown).pageLayout,'Unrecognized declaration');
assert.doesNotMatch(JSON.stringify(audit.inspectPdfInitialView(unknown)),/PRIVATE_B24/);
const conflicting=Buffer.from(fixture(guides[4]).toString('latin1').replace('/S /URI /URI','/S /Foo /URI'),'latin1');
assert.equal(audit.inspectPdfLinkActionTypes(conflicting).counts.other,1);
console.log('PDF review checks: six exact guides and empty, size, malformed, format and privacy checks passed.');
