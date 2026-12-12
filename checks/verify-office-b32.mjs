import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import JSZip from 'jszip';
import {DOMParser,XMLSerializer} from '@xmldom/xmldom';
import {replaceWordBodyText,freezeWorksheetPanes,setPowerPointSlideVisibility} from '../lib/office-local-inspections.ts';
import {officeB32Docx} from '../lib/office-b32-samples.ts';
import {officeB31Xlsx,officeB31Pptx} from '../lib/office-b31-samples.ts';
Object.assign(globalThis,{DOMParser,XMLSerializer});
const parser=new DOMParser(),proto=Object.getPrototypeOf(parser.parseFromString('<t/>','application/xml').documentElement);
if(!('children' in proto))Object.defineProperty(proto,'children',{get(){return Array.from(this.childNodes).filter(n=>n.nodeType===1);}});
const attr=proto.getAttribute;proto.getAttribute=function(name){return this.hasAttribute(name)?attr.call(this,name):null;};
const data=async n=>new Uint8Array(await readFile(new URL('../public/samples/office-b32/'+n,import.meta.url)));
const zip=async value=>JSZip.loadAsync(value,{checkCRC32:true,createFolders:false});
async function only(original,output,path){
 const a=await zip(original),b=await zip(output);
 assert.deepEqual(Object.keys(a.files).sort(),Object.keys(b.files).sort());
 for(const n of Object.keys(a.files))if(n!==path&&!a.files[n].dir)assert.deepEqual(await a.file(n).async('uint8array'),await b.file(n).async('uint8array'),n);
 return b.file(path).async('string');
}
for(const [name,find,replace,expected] of [
 ['room-handout.docx','Room Alpha','Room Cedar','Room Cedar opens. Room Cedar closes.'],
 ['editor-copy.docx','<draft>','Ready & approved','配送 Ready &amp; approved &amp; 編集']]){
 const file=await data(name),result=await replaceWordBodyText(file,find,replace);
 const body=await only(file,result.bytes,'word/document.xml');assert.ok(body.includes(expected));assert.ok(body.includes(name.startsWith('room')?'<w:b':'<w:i'));
 if(name.startsWith('editor'))assert.ok(body.includes('&lt;draft&gt; inside a table'));
}
const word=await data('room-handout.docx'),wordZip=await zip(word);
wordZip.file('word/document.xml',(await wordZip.file('word/document.xml').async('string')).replace('Room Alpha opens. Room Alpha closes.','Room </w:t></w:r><w:r><w:t>Alpha opens; other text.'),{createFolders:false});
await assert.rejects(replaceWordBodyText(await wordZip.generateAsync({type:'uint8array'}),'Room Alpha','New room'),/spans/);
await assert.rejects(replaceWordBodyText(word,'Nonexistent','Replacement'),/No matching/);
for(const [name,index,r,c,anchor,active] of [['stock-header.xlsx',1,1,0,'A2','bottomLeft'],['visit-review.xlsx',3,2,2,'C3','bottomRight']]){
 const file=await data(name),result=await freezeWorksheetPanes(file,index,r,c);
 const raw=await only(file,result.bytes,'xl/worksheets/sheet'+index+'.xml');
 const doc=parser.parseFromString(raw,'application/xml'),pane=doc.getElementsByTagNameNS('*','pane').item(0);
 assert.equal(pane.getAttribute('topLeftCell'),anchor);assert.equal(pane.getAttribute('activePane'),active);
 assert.equal(pane.getAttribute('ySplit'),String(r));assert.equal(pane.getAttribute('xSplit'),c?String(c):null);
 assert.equal(doc.getElementsByTagNameNS('*','selection').length,index===1?1:3);
 if(index===1)assert.ok(raw.includes('<f>B2+1</f>'));
 const cleared=await freezeWorksheetPanes(new Uint8Array(result.bytes),index,0,0);
 assert.doesNotMatch(await only(file,cleared.bytes,'xl/worksheets/sheet'+index+'.xml'),/<(?:[a-z]+:)?pane\b/);
}
await assert.rejects(freezeWorksheetPanes(await data('visit-review.xlsx'),2,1,1),/visible worksheet/);
for(const [name,mode,flag] of [['appendix.pptx','hide','0'],['review-deck.pptx','show','1']]){
 const file=await data(name),result=await setPowerPointSlideVisibility(file,2,mode);
 const raw=await only(file,result.bytes,'ppt/slides/slide2.xml');assert.ok(raw.includes('Detailed appendix'));
 assert.equal(parser.parseFromString(raw,'application/xml').documentElement.getAttribute('show'),flag);
 await assert.rejects(setPowerPointSlideVisibility(file,4,mode),/not present/);
}
const bytes=async f=>new Uint8Array(await f[0].arrayBuffer());
await replaceWordBodyText(await bytes(officeB32Docx()),'Room Alpha','Room Cedar');
await freezeWorksheetPanes(await bytes(officeB31Xlsx()),1,1,0);
await setPowerPointSlideVisibility(await bytes(officeB31Pptx()),2,'hide');
console.log('B32 Office: six native outputs, unrelated members exact, three built-ins, negatives passed.');
