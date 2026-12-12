import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PDFDocument} from 'pdf-lib';
import * as audit from '../lib/pdf-resource-audits.ts';
import {pdfB25Guides as guides} from '../lib/pdf-b25-guides.ts';
const cases=JSON.parse(readFileSync('checks/pdf-b25-cases.json','utf8'));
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
 assert.doesNotMatch(JSON.stringify(report),/PRIVATE_B25|example\.invalid/);
}
const empty=await PDFDocument.create();
empty.addPage([300,240]);
const classic=await empty.save({useObjectStreams:false,addDefaultPage:false,updateFieldAppearances:false});
assert.equal(audit.inspectPdfTabOrder(classic).pages[0].order,"Not declared");
assert.equal(audit.inspectPdfPrintPresets(classic).rangeStatus,"Not declared");
assert.equal(audit.inspectPdfPresentationTiming(classic).pages[0].advanceSeconds,null);
const modern=await empty.save({useObjectStreams:true,addDefaultPage:false,updateFieldAppearances:false});
for(const kind of new Set(cases.map(c=>c.api))){
 assert.throws(()=>audit[kind](new Uint8Array()),/valid PDF header/);
 assert.throws(()=>audit[kind](new Uint8Array(8*1024*1024+1)),/8 MiB/);
 assert.throws(()=>audit[kind](modern),/Cross-reference streams are not supported/);
 const truncated=fixture(guides[0]).subarray(0,-10);
 assert.throws(()=>audit[kind](truncated),/unsupported or inconsistent/);
}
const tabFixture=fixture(guides[0]).toString('latin1');
for(const [name,order] of [['A','Annotation array order'],['W','Widget order'],['Z','Unrecognized declaration']]){
 const changed=Buffer.from(tabFixture.replace('/Tabs /R','/Tabs /'+name),'latin1');
 assert.equal(audit.inspectPdfTabOrder(changed).pages[0].order,order);
}
const rangeFixture=fixture(guides[2]).toString('latin1');
for(const list of ['0 1 3 3','2 1 3 3','1   3 3']){
 const changed=Buffer.from(rangeFixture.replace('1 1 3 3',list),'latin1');
 assert.equal(audit.inspectPdfPrintPresets(changed).rangeStatus,'Invalid page ranges');
 assert.deepEqual(audit.inspectPdfPrintPresets(changed).ranges,[]);
}
console.log('PDF tab order, print presets and presentation timing: exact six guides, samples, malformed input and declaration bounds passed.');
