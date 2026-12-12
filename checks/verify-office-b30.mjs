import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import {DOMParser} from '@xmldom/xmldom';
import {excelValuesOnlyCopy,wordEmbeddedImagesZip} from '../lib/office-local-inspections.ts';
import {markdownToPowerPoint,parseSlideMarkdown} from '../lib/office-b30.ts';
globalThis.DOMParser=DOMParser;
const proto=Object.getPrototypeOf(new DOMParser().parseFromString('<n/>','application/xml').documentElement);
if(!('children' in proto))Object.defineProperty(proto,'children',{get(){return Array.from(this.childNodes).filter(n=>n.nodeType===1);}});
const attr=proto.getAttribute;proto.getAttribute=function(name){return this.hasAttribute(name)?attr.call(this,name):null;};
const data=async name=>new Uint8Array(await readFile(new URL('../public/samples/office-b30/'+name,import.meta.url)));
for(const [name,n] of [['training-slides.md',2],['review-slides.md',1]]){
 const result=await markdownToPowerPoint(new File([await data(name)],name)),z=await JSZip.loadAsync(result.bytes);
 assert.equal(Object.keys(z.files).filter(p=>/^ppt\/slides\/slide[0-9]+\.xml$/.test(p)).length,n);
 const s=await z.file('ppt/slides/slide1.xml').async('string');
 assert.match(s,n===2?/Trail briefing/:/Révision d’été/);
 assert.equal((s.match(/<a:buChar /g)??[]).length,n);
 assert.doesNotMatch(await z.file('ppt/slides/_rels/slide1.xml.rels').async('string'),/TargetMode="External"|example\.invalid/);
}
assert.throws(()=>parseSlideMarkdown('not a deck'),/Start/);
for(const name of ['cached-totals.xlsx','literal-review.xlsx']){
 const r=await excelValuesOnlyCopy(await data(name)),b=XLSX.read(r.bytes,{type:'array'});
 if(name.startsWith('cached')){
  assert.deepEqual(b.SheetNames,['Totals','Range']);
  assert.deepEqual([b.Sheets.Totals.A1.v,b.Sheets.Totals.B1.v,b.Sheets.Range.C2.v],[42,true,12.5]);
  assert.match(r.summary,/1 hidden sheet/);
 }else{
  assert.deepEqual([b.Sheets.Review.A1.t,b.Sheets.Review.A1.v,b.Sheets.Review.B1.t,b.Sheets.Review.B1.v,b.Sheets.Review.A3.v],['s','=1+2','s','=SUM(A9)','東京']);
 }
 for(const sheet of Object.values(b.Sheets))for(const cell of Object.values(sheet).filter(e=>typeof e==='object'))assert(!cell.f&&!cell.l);
}
const broken=await JSZip.loadAsync(await data('cached-totals.xlsx'));
const part='xl/worksheets/sheet1.xml',xml=await broken.file(part).async('string');
for(const [needle,replacement,error] of [['<v>42</v>','',/no cached value/],['<v>42</v>','<v>1e-324</v>',/precision/],['<v>42</v>','<v>9007199254740993</v>',/precision/],['t="n"><f>6*7</f><v>42</v>','t="e"><f>6*7</f><v>#VALUE!</v>',/Stored errors/]]){
 broken.file(part,xml.replace(needle,replacement));
 await assert.rejects(excelValuesOnlyCopy(await broken.generateAsync({type:'uint8array'})),error);
}
for(const [name,parts,names] of [['manual-originals.docx',['blue.jpg','maroon.png'],['image-01.jpg','image-02.png']],['editor-linked.docx',['maroon.png'],['image-01.png']]]){
 const bytes=await data(name),src=await JSZip.loadAsync(bytes);
 const result=await wordEmbeddedImagesZip(bytes),dst=await JSZip.loadAsync(result.bytes,{checkCRC32:true});
 assert.deepEqual(Object.keys(dst.files),names);
 for(const [i,p] of parts.entries())assert.deepEqual(await dst.file(names[i]).async('uint8array'),await src.file('word/media/'+p).async('uint8array'));
 assert.match(result.summary,parts.length===1?/Skipped 1 linked reference/:/1 repeats/);
}
console.log('Six Office native-workflow oracles and malformed-input tests passed.');
