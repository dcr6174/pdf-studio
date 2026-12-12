import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {DOMParser} from '@xmldom/xmldom';
import JSZip from 'jszip';
import {wordReferencedFootnotes,powerpointTableMarkdown,spreadsheetFormulaText} from '../lib/office-local-inspections.ts';
import {officeB26Guides} from '../lib/office-b26-guides.ts';

const prototype=Object.getPrototypeOf(new DOMParser().parseFromString('<x/>','application/xml').documentElement);
if(!('children'in prototype))Object.defineProperty(prototype,'children',{get:function(){return Array.from(this.childNodes??[]).filter(n=>n.nodeType===1);}});
const raw=prototype.getAttribute,rawNS=prototype.getAttributeNS;
prototype.getAttribute=function(name){return this.hasAttribute(name)?raw.call(this,name):null;};
prototype.getAttributeNS=function(ns,name){return this.hasAttributeNS(ns,name)?rawNS.call(this,ns,name):null;};
globalThis.DOMParser=DOMParser;
const jobs={
 'docx-referenced-footnotes-to-text':bytes=>wordReferencedFootnotes(bytes),
 'pptx-table-to-markdown':(bytes,v)=>powerpointTableMarkdown(bytes,Number(v['Slide number (in presentation order)']),Number(v['Table number (in drawing order)'])),
 'xlsx-formulas-to-json':(bytes,v)=>spreadsheetFormulaText(bytes,Number(v['Worksheet number (in workbook order)']))
};
const cases=JSON.parse(await readFile(new URL('./office-b26-cases.json',import.meta.url),'utf8'));
assert.equal(cases.length,6);
assert.equal(new Set(cases.map(c=>c.slug)).size,6);
const byTool=new Map();
for(const c of cases){
 const guide=officeB26Guides.find(x=>x.slug===c.slug);
 assert(guide&&guide.tool===c.tool&&guide.expected===c.expected);
 const bytes=await readFile(new URL('../public'+guide.sampleAsset,import.meta.url));
 const actual=await jobs[c.tool](bytes,c.settings);
 assert.equal(actual,c.expected,c.slug);
 assert.doesNotMatch(actual,/PRIVATE_B26/);
 byTool.set(c.tool,{c,bytes});
}
for(const job of Object.values(jobs)){
 await assert.rejects(()=>job(new Uint8Array([8,3]),{}),/standard, unencrypted/);
 await assert.rejects(()=>job(new Uint8Array(8*1024*1024+1),{}),/8 MiB/);
}
const edits=[
 ['docx-referenced-footnotes-to-text','word/_rels/document.xml.rels',s=>s.replace('Target="footnotes.xml"','TargetMode="External" Target="https://example.test/private"'),/conventional internal/],
 ['docx-referenced-footnotes-to-text','word/footnotes.xml',s=>s.replace('w:id="2"','w:id="3"'),/no normal definition/],
 ['pptx-table-to-markdown','ppt/slides/slide1.xml',s=>s.replace('<a:tc>','<a:tc gridSpan="2">'),/Merged PowerPoint cells/],
 ['pptx-table-to-markdown','ppt/slides/slide1.xml',s=>s.replace('<p:sld xmlns:p=', '<p:sld show="0" xmlns:p='),/slide is hidden/],
 ['xlsx-formulas-to-json','xl/workbook.xml',s=>s.replace('name="Review"','state="veryHidden" name="Review"'),/worksheet is hidden/],
 ['xlsx-formulas-to-json','xl/worksheets/sheet2.xml',s=>s.replace('r="C2"','r="ZZZ2"'),/unsupported or repeated/]
];
for(const [tool,path,mutate,err] of edits){
 const {c,bytes}=byTool.get(tool),zip=await JSZip.loadAsync(bytes),original=await zip.file(path).async('string'),next=mutate(original);
 assert.notEqual(next,original);
 zip.file(path,next);
 const changed=await zip.generateAsync({type:'uint8array'});
 await assert.rejects(()=>jobs[tool](changed,c.settings),err);
}
const p=byTool.get('pptx-table-to-markdown').bytes,x=byTool.get('xlsx-formulas-to-json').bytes;
await assert.rejects(()=>powerpointTableMarkdown(p,1,2),/table number from 1 to 1/);
await assert.rejects(()=>powerpointTableMarkdown(p,2,1),/no native PowerPoint tables/);
await assert.rejects(()=>spreadsheetFormulaText(x,3),/worksheet number from 1 to 2/);
assert.deepEqual(JSON.parse(await spreadsheetFormulaText(x,1)),{worksheet:1,formulas:[],skipped:[]});
console.log('Office B26: six guide payloads, malformed/oversize archives, external rejection, hidden-slide/sheet, merged-table and source bounds pass');
