import {assertConsolidatedOfficeGuide} from './office-consolidated-guide.mjs';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DOMParser } from '@xmldom/xmldom';
import JSZip from 'jszip';
import { pptxTableMergeAudit, xlsxErrorCellAudit, docxCommentAnchorAudit } from '../lib/office-local-inspections.ts';
import { officeBatch22Guides } from '../lib/office-batch22-guides.ts';

// Adapt test-only XML DOM fields to the browser interface.
const prototype=Object.getPrototypeOf(new DOMParser().parseFromString('<x/>','application/xml').documentElement);
const adapt=(key,value)=>{if(!(key in prototype))Object.defineProperty(prototype,key,{get:value});};
adapt('children',function(){return Array.from(this.childNodes??[]).filter(n=>n.nodeType===1);});
adapt('parentElement',function(){return this.parentNode?.nodeType===1?this.parentNode:null;});
const nativeAttr=prototype.getAttribute,nativeAttrNS=prototype.getAttributeNS;
prototype.getAttribute=function(name){return this.hasAttribute(name)?nativeAttr.call(this,name):null;};
prototype.getAttributeNS=function(ns,name){return this.hasAttributeNS(ns,name)?nativeAttrNS.call(this,ns,name):null;};
globalThis.DOMParser=DOMParser;
const tools={'pptx-table-merge-audit':pptxTableMergeAudit,'xlsx-error-cell-audit':xlsxErrorCellAudit,'docx-comment-anchor-audit':docxCommentAnchorAudit};
const consolidated={'powerpoint-file-check':{legacy:'pptx-table-merge-audit',section:'table-merges'},'excel-file-check':{legacy:'xlsx-error-cell-audit',section:'errors'},'word-file-check':{legacy:'docx-comment-anchor-audit',section:'comments'}};
const tests=[];
for(const g of officeBatch22Guides){
 const bytes=await readFile(new URL('../public'+g.sampleAsset,import.meta.url));
 const check=consolidated[g.tool];
 assert.ok(check,g.slug+' routes to the appropriate inspector');
 const result=JSON.stringify(await tools[check.legacy](bytes),null,2)+'\n';
 await assertConsolidatedOfficeGuide(g,bytes,check.section,g.expected);
 assert.equal(result,g.expected,g.slug);
 assert.doesNotMatch(result,/PRIVATE_B22/);
 tests.push({tool:check.legacy,bytes});
}
for(const fn of Object.values(tools))await assert.rejects(()=>fn(new Uint8Array([34,12])));

const cases=[
 ['pptx-table-merge-audit','ppt/slides/slide2.xml',s=>s.replace('rowSpan="2" gridSpan="2"','rowSpan="2" gridSpan="4"'),/span does not fit/],
 ['xlsx-error-cell-audit','xl/worksheets/sheet2.xml',s=>s.replace('r="D9"','r="ZZZ9"'),/unsupported or repeated Excel address/],
 ['docx-comment-anchor-audit','word/document.xml',s=>s.replace('commentRangeStart w:id="0"','commentRangeStart w:id="PRIVATE_B22"'),/invalid ID/],
];
for(const fn of Object.values(tools))await assert.rejects(()=>fn(new Uint8Array(8*1024*1024+1)),/up to 8 MiB/);
for(const [tool,part,edit,expected] of cases){
 const input=tests.findLast(v=>v.tool===tool).bytes;
 const z=await JSZip.loadAsync(input),original=await z.file(part).async('string'),changed=edit(original);
 assert.notEqual(original,changed);
 z.file(part,changed);
 await assert.rejects(()=>z.generateAsync({type:'uint8array'}).then(tools[tool]),expected);
}
console.log('Office batch 22: 6 exact report fixtures and 6 malformed input checks passed');
