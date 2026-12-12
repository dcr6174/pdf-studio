import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import JSZip from 'jszip';
import {DOMParser,XMLSerializer} from '@xmldom/xmldom';
import {setWordParagraphBreak,setWorksheetTabColor,reorderPowerPointSlides} from '../lib/office-local-inspections.ts';
import {officeB32Docx} from '../lib/office-b32-samples.ts';
import {officeB31Xlsx,officeB31Pptx} from '../lib/office-b31-samples.ts';
Object.assign(globalThis,{DOMParser,XMLSerializer});
const parser=new DOMParser(),proto=Object.getPrototypeOf(parser.parseFromString('<t/>','application/xml').documentElement);
if(!('children' in proto))Object.defineProperty(proto,'children',{get(){return Array.from(this.childNodes).filter(n=>n.nodeType===1);}});
if(!('firstElementChild' in proto))Object.defineProperty(proto,'firstElementChild',{get(){return this.children[0]??null;}});
const attr=proto.getAttribute;proto.getAttribute=function(name){return this.hasAttribute(name)?attr.call(this,name):null;};
const data=async n=>new Uint8Array(await readFile(new URL('../public/samples/'+n,import.meta.url)));
const zip=async value=>JSZip.loadAsync(value,{checkCRC32:true,createFolders:false});
const w='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const r='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
async function only(original,output,path){
 const a=await zip(original),b=await zip(output);
 assert.deepEqual(Object.keys(a.files).sort(),Object.keys(b.files).sort());
 for(const n of Object.keys(a.files))if(n!==path&&!a.files[n].dir)assert.deepEqual(await a.file(n).async('uint8array'),await b.file(n).async('uint8array'),n);
 return b.file(path).async('string');
}
const parse=s=>parser.parseFromString(s,'application/xml');
for(const [name,index,mode,flag,needle] of [['room-handout.docx',2,'on','1','Room Alpha opens.'],['editor-copy.docx',1,'off','0','配送 &lt;draft&gt; &amp; 編集']]){
 const original=await data('office-b32/'+name),result=await setWordParagraphBreak(original,index,mode);
 const raw=await only(original,result.bytes,'word/document.xml');
 assert.ok(raw.includes(needle));
 const paras=Array.from(parse(raw).getElementsByTagNameNS(w,'body')[0].children).filter(n=>n.localName==='p');
 assert.equal(paras[index-1].getElementsByTagNameNS(w,'pageBreakBefore')[0].getAttributeNS(w,'val'),flag);
 const cleared=await setWordParagraphBreak(new Uint8Array(result.bytes),index,'inherit');
 assert.equal(parse(await only(original,cleared.bytes,'word/document.xml')).getElementsByTagNameNS(w,'pageBreakBefore').length,0);
}
await assert.rejects(setWordParagraphBreak(await data('office-b32/editor-copy.docx'),2,'on'),/was not found/);
for(const [name,index,hex,rgb] of [['office-b32/stock-header.xlsx',1,'#287A49','FF287A49'],['office-b33/colored-visit-tab.xlsx',3,'',null]]){
 const original=await data(name),result=await setWorksheetTabColor(original,index,hex);
 const raw=await only(original,result.bytes,'xl/worksheets/sheet'+index+'.xml'),colors=parse(raw).getElementsByTagNameNS('*','tabColor');
 assert.equal(colors.length,rgb?1:0);if(rgb)assert.equal(colors[0].getAttribute('rgb'),rgb);
 if(index===1)assert.ok(raw.includes('<f>B2+1</f>'));
}
await assert.rejects(setWorksheetTabColor(await data('office-b32/visit-review.xlsx'),2,'#ffffff'),/visible worksheet/);
for(const [name,order,expected] of [['appendix.pptx','3, 1, 2',[2,0,1]],['review-deck.pptx','1, 3, 2',[0,2,1]]]){
 const original=await data('office-b32/'+name),result=await reorderPowerPointSlides(original,order);
 const raw=await only(original,result.bytes,'ppt/presentation.xml');
 const prev=await (await zip(original)).file('ppt/presentation.xml').async('string');
 const ids=s=>Array.from(parse(s).getElementsByTagNameNS('*','sldId')).map(n=>n.getAttributeNS(r,'id'));
 assert.deepEqual(ids(raw),expected.map(i=>ids(prev)[i]));
 await assert.rejects(reorderPowerPointSlides(original,'1, 1, 2'),/once/);
}
const bytes=async f=>new Uint8Array(await f[0].arrayBuffer());
await setWordParagraphBreak(await bytes(officeB32Docx()),1,'on');
await setWorksheetTabColor(await bytes(officeB31Xlsx()),1,'#287A49');
await reorderPowerPointSlides(await bytes(officeB31Pptx()),'2, 1');
console.log('B33 Office: six native outputs, unrelated members exact, three built-ins, negatives passed.');
