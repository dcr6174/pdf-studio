import {assertConsolidatedOfficeGuide} from './office-consolidated-guide.mjs';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DOMParser } from '@xmldom/xmldom';
import JSZip from 'jszip';
import { pptxMasterArtworkAudit, xlsxGridlineViewAudit, docxLineNumberingAudit } from '../lib/office-local-inspections.ts';
import { officeBatch21Guides } from '../lib/office-batch21-guides.ts';

// Adapt test-only XML DOM fields to the browser interface.
const prototype=Object.getPrototypeOf(new DOMParser().parseFromString('<x/>','application/xml').documentElement);
const adapt=(key,value)=>{if(!(key in prototype))Object.defineProperty(prototype,key,{get:value});};
adapt('children',function(){return Array.from(this.childNodes??[]).filter(n=>n.nodeType===1);});
adapt('parentElement',function(){return this.parentNode?.nodeType===1?this.parentNode:null;});
const nativeAttr=prototype.getAttribute,nativeAttrNS=prototype.getAttributeNS;
prototype.getAttribute=function(name){return this.hasAttribute(name)?nativeAttr.call(this,name):null;};
prototype.getAttributeNS=function(ns,name){return this.hasAttributeNS(ns,name)?nativeAttrNS.call(this,ns,name):null;};
globalThis.DOMParser=DOMParser;
const tools={'pptx-master-artwork-audit':pptxMasterArtworkAudit,'xlsx-gridline-view-audit':xlsxGridlineViewAudit,'docx-line-numbering-audit':docxLineNumberingAudit};
const consolidated={'powerpoint-file-check':{legacy:'pptx-master-artwork-audit',section:'master-artwork'},'excel-file-check':{legacy:'xlsx-gridline-view-audit',section:'gridlines'},'word-file-check':{legacy:'docx-line-numbering-audit',section:'line-numbering'}};
const tests=[];
for(const g of officeBatch21Guides){
 const bytes=await readFile(new URL('../public'+g.sampleAsset,import.meta.url));
 const check=consolidated[g.tool];
 assert.ok(check,g.slug+' routes to the appropriate inspector');
 const result=JSON.stringify(await tools[check.legacy](bytes),null,2)+'\n';
 await assertConsolidatedOfficeGuide(g,bytes,check.section,g.expected);
 assert.equal(result,g.expected,g.slug);
 assert.doesNotMatch(result,/PRIVATE_B21/);
 tests.push({tool:check.legacy,bytes});
}
for(const fn of Object.values(tools))await assert.rejects(()=>fn(new Uint8Array([34,12])));
const cases=[
 ['pptx-master-artwork-audit','ppt/slides/slide1.xml',s=>s.replace('showMasterSp="1"','showMasterSp="unknown"'),/stored Office view switch/],
 ['xlsx-gridline-view-audit','xl/worksheets/sheet1.xml',s=>s.replace('showRowColHeaders="0"','showRowColHeaders="sometimes"'),/stored Office view switch/],
 ['docx-line-numbering-audit','word/document.xml',s=>s.replace('w:countBy="2"','w:countBy="70000"'),/line-numbering value is outside/],
];
for(const [tool,part,edit,expected] of cases){
 const input=tests.findLast(v=>v.tool===tool).bytes;
 const z=await JSZip.loadAsync(input),original=await z.file(part).async('string'),changed=edit(original);
 assert.notEqual(original,changed);
 z.file(part,changed);
 await assert.rejects(()=>z.generateAsync({type:'uint8array'}).then(tools[tool]),expected);
}
console.log('Office batch 21: 6 exact report fixtures and 6 malformed input checks passed');
