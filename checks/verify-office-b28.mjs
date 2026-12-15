import {assertConsolidatedOfficeGuide} from './office-consolidated-guide.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {DOMParser} from '@xmldom/xmldom';
import JSZip from 'jszip';
import {wordTextBoxes,excelNumberFormatProfile,powerpointAnimationFinder} from '../lib/office-local-inspections.ts';
import {officeB28Guides} from '../lib/office-b28-guides.ts';

const proto=Object.getPrototypeOf(new DOMParser().parseFromString('<x/>','application/xml').documentElement);
if(!('children'in proto))Object.defineProperty(proto,'children',{get:function(){return Array.from(this.childNodes??[]).filter(n=>n.nodeType===1);}});
const raw=proto.getAttribute,rawNS=proto.getAttributeNS;
proto.getAttribute=function(name){return this.hasAttribute(name)?raw.call(this,name):null;};
proto.getAttributeNS=function(ns,name){return this.hasAttributeNS(ns,name)?rawNS.call(this,ns,name):null;};
globalThis.DOMParser=DOMParser;

const funcs={'docx-text-box-to-txt':wordTextBoxes,'xlsx-number-format-profile':excelNumberFormatProfile,'pptx-animated-slide-finder':powerpointAnimationFinder};
const cases=JSON.parse(await readFile(new URL('./office-b28-cases.json',import.meta.url),'utf8'));
assert.equal(cases.length,6);
const examples=new Map();
for(const c of cases){
 const g=officeB28Guides.find(x=>x.slug===c.slug);
 assert(g&&g.tool===(c.tool==='pptx-animated-slide-finder'?'powerpoint-file-check':c.tool)&&g.expected===c.expected);
 const file=await readFile(new URL('../public'+g.sampleAsset,import.meta.url));
 const position=Number(Object.values(c.settings)[0]??1);
 const result=await funcs[c.tool](file,position);
 const rendered=typeof result==='string'?result:JSON.stringify(result,null,2);
 assert.equal(rendered,c.expected,c.slug);
 if(g.tool==='powerpoint-file-check')await assertConsolidatedOfficeGuide(g,file,'animations',c.expected);
 assert.doesNotMatch(rendered,/PRIVATE_B28|PRIVATE_B27|12345/);
 examples.set(c.tool,{file,position});
}
for(const fn of Object.values(funcs)){
 await assert.rejects(()=>fn(new Uint8Array([0,1]),1),/standard, unencrypted/);
 await assert.rejects(()=>fn(new Uint8Array(8*1024*1024+1),1),/8 MiB/);
}
const edits=[
 ['docx-text-box-to-txt','word/document.xml','<w:t>తెలుగు</w:t>','<w:fldChar w:fldCharType="begin"/>',/fields or embedded/],
 ['docx-text-box-to-txt','word/document.xml','<w:t>తెలుగు</w:t>','<w:rPr><w:vanish/></w:rPr><w:t>తెలుగు</w:t>',/hidden text/],
 ['xlsx-number-format-profile','xl/worksheets/sheet1.xml','s="3"','s="999"',/undefined workbook style/],
 ['xlsx-number-format-profile','xl/styles.xml','numFmtId="14"','numFmtId="165"',/undefined custom number format/],
 ['pptx-animated-slide-finder','ppt/slides/slide1.xml','show="0"','show="invalid"',/invalid visibility flag/],
 ['pptx-animated-slide-finder','ppt/slides/slide1.xml','<p:timing>','<p:timing/><p:timing>',/more than one timing section/],
];
for(const [tool,path,needle,replacement,err] of edits){
 const {position,file}=examples.get(tool);
 const zip=await JSZip.loadAsync(file),s=await zip.file(path).async('string'),updated=s.replace(needle,replacement);
 assert.notEqual(updated,s);
 zip.file(path,updated);
 await assert.rejects(()=>zip.generateAsync({type:'uint8array'}).then(b=>funcs[tool](b,position)),err);
}
console.log('PASS batch 28 Office: six exact cases, bounded input, guarded formatting and timing, private content omitted where expected.');
