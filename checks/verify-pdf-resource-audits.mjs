import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PDFDocument} from 'pdf-lib';
import {inspectPdfEncodedSizes as sizes,inspectPdfFontResources as fonts,pdfResourceMaxBytes} from '../lib/pdf-resource-audits.ts';

const read=name=>readFileSync(new URL('../public/samples/pdf-resource-audit/'+name+'.pdf',import.meta.url));
const shared=read('shared-standard-faces'),embedded=read('embedded-fixture-face'),image=read('shared-image-payload'),attachment=read('delivery-attachment-payload');
assert.deepEqual(fonts(shared),{pageCount:2,uniqueFontResources:2,fonts:[
 {name:'Helvetica',subtype:'Type1',embedding:'No embedded stream',programKeys:[],subsetName:false,pages:[1,2]},
 {name:'Courier',subtype:'Type1',embedding:'No embedded stream',programKeys:[],subsetName:false,pages:[2]},
]});
assert.deepEqual(fonts(embedded).fonts.find(f=>f.subsetName),{name:'AAAAAA+FixtureA',subtype:'TrueType',embedding:'Embedded stream present',programKeys:['FontFile2'],subsetName:true,pages:[1]});
assert.deepEqual(sizes(image),{fileBytes:865,indexedObjects:7,encodedStreams:2,encodedStreamBytes:36,otherFileBytes:829,categories:{
 images:{streams:1,bytes:4},fontPrograms:{streams:0,bytes:0},attachments:{streams:0,bytes:0},
 pageContents:{streams:1,bytes:32},formResources:{streams:0,bytes:0},other:{streams:0,bytes:0},
},largest:[{object:6,generation:0,group:'pageContents',bytes:32},{object:5,generation:0,group:'images',bytes:4}]});
assert.equal(sizes(attachment).fileBytes,1986);
assert.deepEqual(sizes(attachment).categories.attachments,{streams:1,bytes:1280});
assert.deepEqual(sizes(attachment).largest[0],{object:6,generation:0,group:'attachments',bytes:1280});
assert.doesNotMatch(JSON.stringify(sizes(attachment)),/proof-checklist|proof checklist/);

const replace=(raw,a,b)=>Buffer.from(raw.toString('latin1').replace(a,b),'latin1');
assert.throws(()=>fonts(Buffer.from('not pdf')),/valid PDF header/);
assert.throws(()=>sizes(new Uint8Array(pdfResourceMaxBytes+1)),/8 MiB/);
assert.throws(()=>sizes(replace(image,/\nstartxref\n\d+/, '\nstartxref\n0')),/inconsistent/);
assert.throws(()=>sizes(replace(image,'\n32\nendobj','\n99\nendobj')),/inconsistent/);
assert.throws(()=>sizes(replace(image,' /Root 1 0 R',' /Encrypt 1 0 R /Root 1 0 R')),/Unlock/);
assert.throws(()=>sizes(replace(image,' /Root 1 0 R',' /Prev 18 /Root 1 0 R')),/Incremental/);
assert.throws(()=>fonts(replace(shared,'[3 0 R 4 0 R]','[2 0 R 4 0 R]')),/inconsistent/);
assert.throws(()=>sizes(replace(image, /000000\d{4} 00000 n /,'0000001010 00000 n ')),/inconsistent/);
const newer=await PDFDocument.create();newer.addPage();
const awaitedDocument=await newer.save({useObjectStreams:true});
assert.throws(()=>fonts(awaitedDocument),/Cross-reference streams/);
console.log("PASS: two PDF resource tools, four independently generated guide fixtures, exact shared/embedded bytes, privacy and malformed/scope checks.");
await import('./verify-pdf-image-color-spaces.mjs');
