import {assertConsolidatedOfficeGuide} from './office-consolidated-guide.mjs';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DOMParser } from '@xmldom/xmldom';
import JSZip from 'jszip';
import { pptxSlidePlaceholderAudit, xlsxRowHeightAudit, docxDirectHiddenRunAudit } from '../lib/office-local-inspections.ts';
import { officeBatch20Guides } from '../lib/office-batch20-guides.ts';

// Adapt test-only XML DOM fields to the browser interface.
const prototype=Object.getPrototypeOf(new DOMParser().parseFromString('<x/>','application/xml').documentElement);
const adapt=(key,value)=>{if(!(key in prototype))Object.defineProperty(prototype,key,{get:value});};
adapt('children',function(){return Array.from(this.childNodes??[]).filter(n=>n.nodeType===1);});
adapt('parentElement',function(){return this.parentNode?.nodeType===1?this.parentNode:null;});
const nativeAttr=prototype.getAttribute,nativeAttrNS=prototype.getAttributeNS;
prototype.getAttribute=function(name){return this.hasAttribute(name)?nativeAttr.call(this,name):null;};
prototype.getAttributeNS=function(ns,name){return this.hasAttributeNS(ns,name)?nativeAttrNS.call(this,ns,name):null;};
globalThis.DOMParser=DOMParser;
const tools={'pptx-slide-placeholder-audit':pptxSlidePlaceholderAudit,'xlsx-row-height-audit':xlsxRowHeightAudit,'docx-direct-hidden-run-audit':docxDirectHiddenRunAudit};
const consolidated={'powerpoint-file-check':{legacy:'pptx-slide-placeholder-audit',section:'placeholders'},'excel-file-check':{legacy:'xlsx-row-height-audit',section:'row-heights'},'word-file-check':{legacy:'docx-direct-hidden-run-audit',section:'hidden-runs'}};
const tests=[];
for(const g of officeBatch20Guides){
 const bytes=await readFile(new URL('../public'+g.sampleAsset,import.meta.url));
 const check=consolidated[g.tool];
 assert.ok(check,g.slug+' routes to the appropriate inspector');
 const result=JSON.stringify(await tools[check.legacy](bytes),null,2)+'\n';
 await assertConsolidatedOfficeGuide(g,bytes,check.section,g.expected);
 assert.equal(result,g.expected,g.slug);
 assert.doesNotMatch(result,/PRIVATE_B20/);
 tests.push({tool:check.legacy,bytes});
}
for(const fn of Object.values(tools))await assert.rejects(()=>fn(new Uint8Array([34,12])));
const cases=[
 ['pptx-slide-placeholder-audit','ppt/slides/slide1.xml',s=>s.replace('type="ctrTitle"','type="unknown-value"'),/placeholder type or index/],
 ['xlsx-row-height-audit','xl/worksheets/sheet1.xml',s=>s.replace('ht="18"','ht="5000"'),/stored row height is malformed/],
 ['docx-direct-hidden-run-audit','word/document.xml',s=>s.replace('w:val="0"','w:val="sometimes"'),/direct hidden-text value is malformed/],
];
for(const [tool,part,edit,expected] of cases){
 const input=tests.findLast(v=>v.tool===tool).bytes;
 const z=await JSZip.loadAsync(input),original=await z.file(part).async('string'),changed=edit(original);
 assert.notEqual(original,changed);
 z.file(part,changed);
 await assert.rejects(()=>z.generateAsync({type:'uint8array'}).then(tools[tool]),expected);
}
console.log('Office batch 20: 6 exact report fixtures and 6 malformed input checks passed');
