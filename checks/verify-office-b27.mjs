import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {DOMParser} from '@xmldom/xmldom';
import JSZip from 'jszip';
import {wordTableCsv,spreadsheetHyperlinkAudit,powerpointSlidePictures} from '../lib/office-local-inspections.ts';
import {officeB27Guides} from '../lib/office-b27-guides.ts';

const proto=Object.getPrototypeOf(new DOMParser().parseFromString('<x/>','application/xml').documentElement);
if(!('children'in proto))Object.defineProperty(proto,'children',{get:function(){return Array.from(this.childNodes??[]).filter(n=>n.nodeType===1);}});
const raw=proto.getAttribute,rawNS=proto.getAttributeNS;
proto.getAttribute=function(name){return this.hasAttribute(name)?raw.call(this,name):null;};
proto.getAttributeNS=function(ns,name){return this.hasAttributeNS(ns,name)?rawNS.call(this,ns,name):null;};
globalThis.DOMParser=DOMParser;

const cases=JSON.parse(await readFile(new URL('./office-b27-cases.json',import.meta.url),'utf8'));
assert.equal(cases.length,6);
assert.equal(new Set(cases.map(c=>c.slug)).size,6);
const examples=new Map(),expectedTypes=new Set();
for(const c of cases){
 const guide=officeB27Guides.find(x=>x.slug===c.slug);
 assert(guide&&guide.tool===c.tool&&guide.expected===c.expected);
 const file=await readFile(new URL('../public'+guide.sampleAsset,import.meta.url));
 const key=c.tool;
 const position=Number(Object.values(c.settings)[0]);
 let result;
 if(key==='docx-table-to-csv')result=await wordTableCsv(file,position);
 else if(key==='xlsx-cell-hyperlink-audit')result=JSON.stringify(await spreadsheetHyperlinkAudit(file,position),null,2);
 else{
  const {report,zip}=await powerpointSlidePictures(file,position);
  result=JSON.stringify(report,null,2);
  const entries=Object.values((await JSZip.loadAsync(zip)).files);
  const hashes=Object.fromEntries(await Promise.all(entries.map(async e=>[e.name,createHash('sha256').update(await e.async('uint8array')).digest('hex')])));
  assert.deepEqual(hashes,c.files);
 }
 assert.equal(result,c.expected,c.slug);
 assert.doesNotMatch(result,/PRIVATE_B27/);
 examples.set(key,{position,file});
 expectedTypes.add(key);
}
assert.equal(expectedTypes.size,3);
for(const fn of [wordTableCsv,spreadsheetHyperlinkAudit,powerpointSlidePictures]){
 await assert.rejects(()=>fn(new Uint8Array([0,1]),1),/standard, unencrypted/);
 await assert.rejects(()=>fn(new Uint8Array(8*1024*1024+1),1),/8 MiB/);
}
const edits=[
 ['docx-table-to-csv','word/document.xml',s=>s.replace('<w:tc>','<w:tc><w:tcPr><w:gridSpan w:val="2"/></w:tcPr>'),wordTableCsv,/Merged Word cells/],
 ['docx-table-to-csv','word/document.xml',s=>s.replace('Region','=TEST'),wordTableCsv,/formula/],
 ['xlsx-cell-hyperlink-audit','xl/workbook.xml',s=>s.replace('name="Draft"','state="hidden" name="Draft"'),spreadsheetHyperlinkAudit,/worksheet is hidden/],
 ['xlsx-cell-hyperlink-audit','xl/worksheets/sheet1.xml',s=>s.replace('ref="C3"','ref="XFE3"'),spreadsheetHyperlinkAudit,/outside the worksheet grid/],
 ['pptx-slide-picture-export','ppt/slides/slide2.xml',s=>s.replace('<p:sld ','<p:sld show="0" '),powerpointSlidePictures,/slide is hidden/],
 ['pptx-slide-picture-export','ppt/slides/_rels/slide2.xml.rels',s=>s.replace('../media/image2.jpeg','../media/not-here.jpeg'),powerpointSlidePictures,/embedded picture is missing/]
];
for(const [tool,path,change,fn,err] of edits){
 const {position,file}=examples.get(tool);
 const zip=await JSZip.loadAsync(file),s=await zip.file(path).async('string'),updated=change(s);
 assert.notEqual(updated,s);
 zip.file(path,updated);
 const changed=await zip.generateAsync({type:'uint8array'});
 await assert.rejects(()=>fn(changed,position),err);
}
console.log('PASS batch 27 Office: six exact worked examples including original image ZIP members, bounded input, and selective exports.');
