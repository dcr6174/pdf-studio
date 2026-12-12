import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import JSZip from 'jszip';
import {DOMParser,XMLSerializer} from '@xmldom/xmldom';
import {replaceSlideLiteralText,removeWordLegacyComments,excelRangeValuesCopy} from '../lib/office-local-inspections.ts';
const parser=new DOMParser({errorHandler:()=>{throw Error('Invalid XML');}});
const proto=Object.getPrototypeOf(parser.parseFromString('<t/>','application/xml').documentElement);
if(!('children' in proto))Object.defineProperty(proto,'children',{get(){return Array.from(this.childNodes).filter(n=>n.nodeType===1);}});
for(const method of ['getAttribute','getAttributeNS']){
 const fn=proto[method],has=method==='getAttribute'?'hasAttribute':'hasAttributeNS';
 proto[method]=function(...args){return this[has](...args)?fn.apply(this,args):null;};
}
Object.assign(globalThis,{DOMParser:class {parseFromString(s,m){return parser.parseFromString(s,m);}},XMLSerializer});
const load=async n=>new Uint8Array(await readFile(new URL('../public/samples/office-b37/'+n,import.meta.url)));
const cases=[
 ['relabel.pptx',input=>replaceSlideLiteralText(input,1,'DRAFT','FINAL')],
 ['module.pptx',input=>replaceSlideLiteralText(input,2,'Module 7','Topic B')],
 ['review.docx',removeWordLegacyComments],
 ['committee.docx',removeWordLegacyComments],
 ['warehouse.xlsx',input=>excelRangeValuesCopy(input,1,'B2:C3')],
 ['lab.xlsx',input=>excelRangeValuesCopy(input,2,'C3:E4')],
];
if(process.env.B37_OUTPUT)await mkdir(process.env.B37_OUTPUT,{recursive:true});
for(const [file,fn] of cases){
 const result=await fn(await load(file));
 assert.ok(result.bytes.byteLength>=2000);
 if(process.env.B37_OUTPUT)await writeFile(join(process.env.B37_OUTPUT,file),new Uint8Array(result.bytes));
 await assert.rejects(()=>fn(new Uint8Array(1)),/package/);
}
await assert.rejects(async()=>replaceSlideLiteralText(await load('relabel.pptx'),3,'DRAFT','FINAL'),/not present/);
await assert.rejects(async()=>replaceSlideLiteralText(await load('relabel.pptx'),1,'DRAFT: split','FINAL'),/No exact match/);
await assert.rejects(async()=>excelRangeValuesCopy(await load('warehouse.xlsx'),2,'A1:A1'),/visible sheet/);
await assert.rejects(async()=>excelRangeValuesCopy(await load('warehouse.xlsx'),1,'B2:XFD5'),/10,000/);
const mod=async(file,path,func)=>{
 const z=await JSZip.loadAsync(await load(file));const xml=await z.file(path).async('string');
 z.file(path,func(xml));return z.generateAsync({type:'uint8array'});
};
const modern=await mod('review.docx','word/_rels/document.xml.rels',s=>s.replace('</Relationships>','<Relationship Id="rModern" Type="http://schemas.microsoft.com/office/2011/relationships/commentsExtended" Target="commentsExtended.xml"/></Relationships>'));
await assert.rejects(()=>removeWordLegacyComments(modern),/comment relationships/);
const hiddenRow=await mod('warehouse.xlsx','xl/worksheets/sheet1.xml',s=>s.replace('<row r="2">','<row r="2" hidden="1">'));
await assert.rejects(()=>excelRangeValuesCopy(hiddenRow,1,'B2:C3'),/hidden row/);
const hiddenCol=await mod('warehouse.xlsx','xl/worksheets/sheet1.xml',s=>s.replace('<sheetData>','<cols><col min="2" max="2" hidden="1"/></cols><sheetData>'));
await assert.rejects(()=>excelRangeValuesCopy(hiddenCol,1,'B2:C3'),/hidden columns/);
const hiddenSlide=await mod('relabel.pptx','ppt/slides/slide1.xml',s=>s.replace('<p:sld ','<p:sld show="0" '));
await assert.rejects(()=>replaceSlideLiteralText(hiddenSlide,1,'DRAFT','FINAL'),/visible slide/);
console.log('B37 positive native, malformed file, hidden grid and slide, unsupported comment relationship and no/cross-run match tests passed.');
