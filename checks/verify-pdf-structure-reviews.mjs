import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PDFDict,PDFDocument,PDFName,PDFString} from 'pdf-lib';
import {inspectPdfAnnotations,comparePdfFormStructure} from '../lib/pdf-structure-reviews.ts';
import {pdfStructureGuides} from '../lib/pdf-structure-guides.ts';
import {getFileTool,runFileTool} from '../lib/file-tools.ts';

const annotations='pdf-annotation-inventory',forms='pdf-form-structure-compare';
const file=async path=>new File([await readFile(new URL('../public'+path,import.meta.url))],'PRIVATE-name.pdf');
const [markGuide,flagsGuide,intakeGuide,approvalGuide]=pdfStructureGuides;
const marks=await file(markGuide.sampleAsset),flags=await file(flagsGuide.sampleAsset);
const intake=await Promise.all([intakeGuide.sampleAsset,intakeGuide.secondSampleAsset].map(file));
const approval=await Promise.all([approvalGuide.sampleAsset,approvalGuide.secondSampleAsset].map(file));
const inlineMatches=async (slug,files)=>{
 const examples=getFileTool(slug).sample();
 for(let i=0;i<files.length;i++)assert.deepEqual(new Uint8Array(await examples[i].arrayBuffer()),new Uint8Array(await files[i].arrayBuffer()));
};
await inlineMatches(annotations,[marks]);await inlineMatches(forms,intake);
const review=await inspectPdfAnnotations(marks);
assert.equal(review.pageCount,2);
assert.equal(review.annotatedPages,2);
assert.equal(review.total,3);
assert.deepEqual(review.pages[0].types.map(t=>[t.type,t.count,t.printFlag]),[['Sticky note',1,1],['Highlight',1,1]]);
assert.deepEqual(review.pages[1].types,[{type:'Redaction mark',count:1,printFlag:0,noViewFlag:0,hiddenFlag:0}]);
const print=await inspectPdfAnnotations(flags);
assert.deepEqual(print.pages[0].types.map(({type,printFlag,noViewFlag,hiddenFlag})=>[type,printFlag,noViewFlag,hiddenFlag]),[['Stamp',1,1,0],['Sticky note',1,0,1],['Link',0,0,0]]);
const intakeDiff=await comparePdfFormStructure(...intake);
assert.equal(intakeDiff.referenceFields,2);
assert.equal(intakeDiff.candidateFields,2);
assert.deepEqual(intakeDiff.added.map(f=>f.name),[['location']]);
assert.deepEqual(intakeDiff.removed.map(f=>f.name),[['legacyCode']]);
assert.deepEqual(intakeDiff.changed,[{name:['email'],changes:[{property:'required',reference:false,candidate:true}]}]);
const reverse=await comparePdfFormStructure(...intake.slice().reverse());
assert.equal(reverse.changed[0].changes[0].candidate,false);
assert.deepEqual(reverse.added,intakeDiff.removed);
const approvals=await comparePdfFormStructure(...approval);
assert.deepEqual(approvals.changed,[
 {name:['notes'],changes:[{property:'readOnly',reference:false,candidate:true}]},
 {name:['approved'],changes:[{property:'type',reference:'Checkbox',candidate:'Single-line text'},{property:'noExport',reference:false,candidate:true}]},
]);
for(const [slug,files,expected] of [[annotations,[flags],print],[forms,intake,intakeDiff],[forms,approval,approvals]]){
 const result=await runFileTool(slug,files);
 const json=await result.download.text();
 assert.deepEqual(JSON.parse(json),expected);
 assert.doesNotMatch(json+result.summary,/PRIVATE|example.invalid|form-intake/);
 assert.equal(result.download.type,'application/json');
}
const doc=await PDFDocument.create({updateMetadata:false});
const page=doc.addPage();
const docFile=async()=>new File([await doc.save({useObjectStreams:false,updateFieldAppearances:false})],'fixture.pdf');
assert.deepEqual(await inspectPdfAnnotations(await docFile()),{pageCount:1,total:0,annotatedPages:0,pages:[]});
assert.deepEqual(await comparePdfFormStructure(await docFile(),await docFile()),{referenceFields:0,candidateFields:0,added:[],removed:[],changed:[]});
const group=doc.context.obj({T:PDFString.of('group'),FT:'Tx',Ff:2,Kids:[]});
const groupRef=doc.context.register(group);
const leaf=doc.context.obj({T:PDFString.of('field'),Parent:groupRef,Kids:[],V:PDFString.of('PRIVATE VALUE')});
const leafRef=doc.context.register(leaf);
const widget=doc.context.obj({Type:'Annot',Subtype:'Widget',Rect:[10,10,30,30],Parent:leafRef,P:page.ref});
const widgetRef=doc.context.register(widget);
group.set(PDFName.of('Kids'),doc.context.obj([leafRef]));
leaf.set(PDFName.of('Kids'),doc.context.obj([widgetRef]));
const acro=doc.context.register(doc.context.obj({Fields:[groupRef]}));
doc.catalog.set(PDFName.of('AcroForm'),acro);
const required=await docFile();
leaf.set(PDFName.of('Ff'),doc.context.obj(0)); // Explicit zero overrides inherited flag.
const nested=await comparePdfFormStructure(required,await docFile());
assert.deepEqual(nested.changed,[{name:['group','field'],changes:[{property:'required',reference:true,candidate:false}]}]);
doc.context.lookup(acro,PDFDict).set(PDFName.of('XFA'),doc.context.obj([]));
await assert.rejects(async()=>comparePdfFormStructure(required,await docFile()),/XFA forms are not supported/);
doc.context.lookup(acro,PDFDict).delete(PDFName.of('XFA'));
leaf.set(PDFName.of('Kids'),doc.context.obj([groupRef]));
await assert.rejects(async()=>comparePdfFormStructure(required,await docFile()),/malformed or duplicate/);
page.node.set(PDFName.of('Annots'),doc.context.obj(Array.from({length:2501},()=>widgetRef)));
await assert.rejects(async()=>inspectPdfAnnotations(await docFile()),/2,500 entries/);
await assert.rejects(()=>inspectPdfAnnotations(new File(['garbage'],'bad.pdf')),/valid PDF header/);
await assert.rejects(()=>inspectPdfAnnotations(new File([new Uint8Array(8*1024*1024+1)],'large.pdf')),/8 MiB/);
console.log('Verified PDF annotation inventory and form comparison with four guide jobs, report privacy, reversal, inheritance and structural error cases.');
