import {assertConsolidatedOfficeGuide} from './office-consolidated-guide.mjs';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DOMParser } from '@xmldom/xmldom';
import JSZip from 'jszip';
import { pptxEmbeddedChartMap, xlsxSheetProtectionAudit, docxTableGridAudit } from '../lib/office-local-inspections.ts';
import { officeBatch18Guides } from '../lib/office-batch18-guides.ts';

// Adapt test-only XML DOM fields to the browser interface.
const prototype=Object.getPrototypeOf(new DOMParser().parseFromString('<x/>','application/xml').documentElement);
const adapt=(key,value)=>{if(!(key in prototype))Object.defineProperty(prototype,key,{get:value});};
adapt('children',function(){return Array.from(this.childNodes??[]).filter(n=>n.nodeType===1);});
adapt('parentElement',function(){return this.parentNode?.nodeType===1?this.parentNode:null;});
const nativeAttr=prototype.getAttribute,nativeAttrNS=prototype.getAttributeNS;
prototype.getAttribute=function(name){return this.hasAttribute(name)?nativeAttr.call(this,name):null;};
prototype.getAttributeNS=function(ns,name){return this.hasAttributeNS(ns,name)?nativeAttrNS.call(this,ns,name):null;};
globalThis.DOMParser=DOMParser;
const tools={'pptx-embedded-chart-map':pptxEmbeddedChartMap,'xlsx-sheet-protection-audit':xlsxSheetProtectionAudit,'docx-table-grid-audit':docxTableGridAudit};
const consolidated={'powerpoint-file-check':{legacy:'pptx-embedded-chart-map',section:'charts'},'excel-file-check':{legacy:'xlsx-sheet-protection-audit',section:'protection'},'word-file-check':{legacy:'docx-table-grid-audit',section:'table-grids'}};
const tests=[];
for(const g of officeBatch18Guides){
 const bytes=await readFile(new URL('../public'+g.sampleAsset,import.meta.url));
 const check=consolidated[g.tool];
 assert.ok(check,g.slug+' routes to the appropriate inspector');
 const result=JSON.stringify(await tools[check.legacy](bytes),null,2)+'\n';
 await assertConsolidatedOfficeGuide(g,bytes,check.section,g.expected);
 assert.equal(result,g.expected,g.slug);
 assert.doesNotMatch(result,/PRIVATE_B18/);
 tests.push({tool:check.legacy,bytes});
}
for(const fn of Object.values(tools))await assert.rejects(()=>fn(new Uint8Array([34,12])));
const cases=[
 ['pptx-embedded-chart-map','ppt/slides/_rels/slide1.xml.rels',s=>s.replace('</Relationships>','<Relationship Id="rId1" Type="x" Target="x"/></Relationships>'),/repeated slide relationship/],
 ['xlsx-sheet-protection-audit','xl/worksheets/sheet1.xml',s=>s.replace('sort="true"','sort="sometimes"'),/protection switch is malformed/],
 ['docx-table-grid-audit','word/document.xml',s=>s.replace('w:val="1"','w:val="-1"'),/table-grid width or span/],
];
for(const [tool,part,edit,expected] of cases){
 const input=tests.findLast(v=>v.tool===tool).bytes;
 const z=await JSZip.loadAsync(input),original=await z.file(part).async('string'),changed=edit(original);
 assert.notEqual(original,changed);
 z.file(part,changed);
 await assert.rejects(()=>z.generateAsync({type:'uint8array'}).then(tools[tool]),expected);
}
console.log('Office batch 18: 6 exact report fixtures and 6 malformed input checks passed');
