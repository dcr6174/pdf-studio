import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PDFDocument} from 'pdf-lib';
import * as audit from '../lib/pdf-resource-audits.ts';
import {pdfB22Guides as guides} from '../lib/pdf-b22-guides.ts';
const cases=JSON.parse(readFileSync('checks/pdf-b22-cases.json','utf8'));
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
 assert.doesNotMatch(JSON.stringify(report),/PRIVATE_B22|example\.invalid/);
}
const empty=await PDFDocument.create();
empty.addPage([300,240]);
const classic=await empty.save({useObjectStreams:false,addDefaultPage:false,updateFieldAppearances:false});
assert.equal(audit.inspectPdfAttachmentLocations(classic).referenceCount,0);
assert.equal(audit.inspectPdfWidgetAppearances(classic).widgetCount,0);
assert.equal(audit.inspectPdfArtworkBounds(classic).declaredPages,0);
const modern=await empty.save({useObjectStreams:true,addDefaultPage:false,updateFieldAppearances:false});
for(const kind of new Set(cases.map(c=>c.api))){
 assert.throws(()=>audit[kind](new Uint8Array()),/valid PDF header/);
 assert.throws(()=>audit[kind](new Uint8Array(8*1024*1024+1)),/8 MiB/);
 assert.throws(()=>audit[kind](modern),/Cross-reference streams are not supported/);
 const truncated=fixture(guides[0]).subarray(0,-10);
 assert.throws(()=>audit[kind](truncated),/unsupported or inconsistent/);
}
const cycle=Buffer.from(fixture(guides[0]).toString('latin1').replace(/<< \/Limits[^\n]+>>/u, text=>('<< /Kids [7 0 R] >>').padEnd(text.length)), 'latin1');
assert.throws(()=>audit.inspectPdfAttachmentLocations(cycle),/embedded-files tree/);
console.log('PDF sharing audits: six exact guide results and private marker omission; empty, classic-only, malformed, cycle and oversized limits passed.');
