import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DOMParser } from '@xmldom/xmldom';
import JSZip from 'jszip';
import { pptxLayoutUsageAudit, xlsxSheetTabColorAudit, docxParagraphBorderAudit } from '../lib/office-local-inspections.ts';
import { officeBatch19Guides } from '../lib/office-batch19-guides.ts';

// Adapt test-only XML DOM fields to the browser interface.
const prototype=Object.getPrototypeOf(new DOMParser().parseFromString('<x/>','application/xml').documentElement);
const adapt=(key,value)=>{if(!(key in prototype))Object.defineProperty(prototype,key,{get:value});};
adapt('children',function(){return Array.from(this.childNodes??[]).filter(n=>n.nodeType===1);});
adapt('parentElement',function(){return this.parentNode?.nodeType===1?this.parentNode:null;});
const nativeAttr=prototype.getAttribute,nativeAttrNS=prototype.getAttributeNS;
prototype.getAttribute=function(name){return this.hasAttribute(name)?nativeAttr.call(this,name):null;};
prototype.getAttributeNS=function(ns,name){return this.hasAttributeNS(ns,name)?nativeAttrNS.call(this,ns,name):null;};
globalThis.DOMParser=DOMParser;
const tools={'pptx-layout-usage-audit':pptxLayoutUsageAudit,'xlsx-sheet-tab-color-audit':xlsxSheetTabColorAudit,'docx-paragraph-border-audit':docxParagraphBorderAudit};
const tests=[];
for(const g of officeBatch19Guides){
 const bytes=await readFile(new URL('../public'+g.sampleAsset,import.meta.url));
 const result=JSON.stringify(await tools[g.tool](bytes),null,2)+'\n';
 assert.equal(result,g.expected,g.slug);
 assert.doesNotMatch(result,/PRIVATE_B19/);
 tests.push({tool:g.tool,bytes});
}
for(const fn of Object.values(tools))await assert.rejects(()=>fn(new Uint8Array([34,12])));
const cases=[
 ['pptx-layout-usage-audit','ppt/slides/_rels/slide1.xml.rels',s=>s.replace('</Relationships>','<Relationship Id="rId999" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout2.xml"/></Relationships>'),/more than one slide layout/],
 ['xlsx-sheet-tab-color-audit','xl/worksheets/sheet2.xml',s=>s.replace('indexed="4"','indexed="999"'),/tab color value is malformed/],
 ['docx-paragraph-border-audit','word/document.xml',s=>s.replace('w:sz="4"','w:sz="9999"'),/border size or spacing/],
];
for(const [tool,part,edit,expected] of cases){
 const input=tests.findLast(v=>v.tool===tool).bytes;
 const z=await JSZip.loadAsync(input),original=await z.file(part).async('string'),changed=edit(original);
 assert.notEqual(original,changed);
 z.file(part,changed);
 await assert.rejects(()=>z.generateAsync({type:'uint8array'}).then(tools[tool]),expected);
}
console.log('Office batch 19: 6 exact report fixtures and 6 malformed input checks passed');
