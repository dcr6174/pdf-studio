import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import JSZip from 'jszip';
import {DOMParser,XMLSerializer} from '@xmldom/xmldom';
import {csvToWordTable} from '../lib/office-b31.ts';
import {workbookVisibleSheetsZip,clearPowerPointSpeakerNoteText} from '../lib/office-local-inspections.ts';
Object.assign(globalThis,{DOMParser,XMLSerializer});
const proto=Object.getPrototypeOf(new DOMParser().parseFromString('<n/>','application/xml').documentElement);
if(!('children' in proto))Object.defineProperty(proto,'children',{get(){return Array.from(this.childNodes).filter(n=>n.nodeType===1);}});
const attr=proto.getAttribute;proto.getAttribute=function(name){return this.hasAttribute(name)?attr.call(this,name):null;};
const data=async name=>new Uint8Array(await readFile(new URL('../public/samples/office-b31/'+name,import.meta.url)));
const trans=async value=>JSZip.loadAsync(value,{checkCRC32:true,createFolders:false});
const content=(z,p)=>z.file(p).async('string');
for(const name of ['stock-codes.csv','editor-copy.csv']){
 const r=await csvToWordTable(new File([await data(name)],name));const s=await content(await trans(r.bytes),'word/document.xml');
 assert.equal((s.match(/<w:tr>/g)??[]).length,3);assert.equal((s.match(/<w:tc>/g)??[]).length,6);assert.match(s,/<w:tblHeader\b/);
 assert.match(s,name.startsWith('stock')?/>0012<.*>0034</s:/>日本語<.*>Line one<.*<\/w:p><w:p>.*>Line two<.*>=1\+2</s);
 assert.doesNotMatch(s,/<w:(fldSimple|instrText|hyperlink)\b/);
}
await assert.rejects(csvToWordTable(new File(['a,a\n1,2'],'bad.csv')),/unique|duplicate/i);
for(const name of ['shift-report.xlsx','meeting-workbook.xlsx']){
 const r=await workbookVisibleSheetsZip(await data(name)),z=await trans(r.bytes),m=JSON.parse(await content(z,'sheets.json'));
 assert.deepEqual(Object.keys(z.files),['sheet-01.csv','sheet-02.csv','sheets.json']);
 if(name.startsWith('shift')){
  assert.deepEqual(m.sheets.map(x=>x.sheet),['Totals','Breakdown']);assert.equal(m.hiddenSheetsOmitted,1);
  assert.equal(await content(z,'sheet-01.csv'),'Total,Stocked\r\n28,TRUE\r\n');assert.equal(await content(z,'sheet-02.csv'),',,\r\n,,7.5\r\n');
 }else{
  assert.deepEqual(m.sheets.map(x=>[x.sheet,x.empty]),[['Résumé',false],['Empty',true]]);
  assert.equal(await content(z,'sheet-01.csv'),'City,Quote\r\n東京,"Test, ""quoted"""\r\n');assert.equal(await content(z,'sheet-02.csv'),'');
 }
}
const f=await trans(await data('meeting-workbook.xlsx')),fpath='xl/worksheets/sheet1.xml';
f.file(fpath,(await content(f,fpath)).replace('&#26481;&#20140;','=1+2'),{createFolders:false});
await assert.rejects(workbookVisibleSheetsZip(await f.generateAsync({type:'uint8array'})),/formula/);
for(const name of ['speaker-draft.pptx','media-and-hidden-notes.pptx']){
 const src=await data(name),a=await trans(src),r=await clearPowerPointSpeakerNoteText(src),b=await trans(r.bytes);
 assert.deepEqual(Object.keys(a.files).sort(),Object.keys(b.files).sort());
 let changes=0;
 for(const p of Object.keys(a.files)){
  if(a.files[p].dir)continue;
  const before=await a.file(p).async('uint8array'),after=await b.file(p).async('uint8array');
  if(/^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(p)){
   assert.notDeepEqual(after,before);changes++;
   const s=new TextDecoder().decode(after);assert.doesNotMatch(s,/Presenter draft|Private-style example|Hidden slide instruction/);assert.match(s,/<a:p\s*\/>/);
  } else assert.deepEqual(after,before,p);
 }
 assert.equal(changes,name.startsWith('speaker')?1:2);
 await assert.rejects(clearPowerPointSpeakerNoteText(new Uint8Array(r.bytes)),/No supported/);
}
console.log('B31 six native Office outputs, untouched ZIP members and invalid inputs pass.');
