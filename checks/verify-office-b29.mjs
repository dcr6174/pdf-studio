import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import {csvToOffice,markdownToOffice,placeSlidePhoto,prepareSlidePhoto,readWordMarkdown} from '../lib/office-b29.ts';
const sample=async name=>new File([await readFile(new URL('../public/samples/office-b29/'+name,import.meta.url))],name);
const docs=[['handoff.md',/5 editable paragraphs.*2 headings.*2 bullet/,/closing\. Confirm the route/],['inert-reference.md',/7 editable paragraphs.*2 headings/,/&lt;a href=/]];
for(const [name,summary,match] of docs){
 const output=await markdownToOffice(await sample(name));const z=await JSZip.loadAsync(output.bytes);
 const xml=await z.file('word/document.xml').async('string');
 assert.match(output.summary,summary);assert.match(xml,match);assert.match(xml,/<w:pStyle w:val="Heading1"\/>/);
 assert.doesNotMatch(await z.file('word/_rels/document.xml.rels').async('string'),/TargetMode="External"|example.invalid/i);
 if(name==='handoff.md')assert.equal((xml.match(/<w:numPr>/g)??[]).length,2);
 else assert.match(xml,/# Not a heading/);
}
for(const [name,values] of [
 ['inventory.csv',[['item','warehouse','code'],['Paper, blue','West','00048'],['Folder "A"','Main','00102']]],
 ['incoming.csv',[['record','note'],['=1+2','line one\nline two'],['+A1','東京']]],
]){
 const output=await csvToOffice(await sample(name));const sheet=XLSX.read(output.bytes,{type:'array'}).Sheets.Data;
 assert.deepEqual(XLSX.utils.sheet_to_json(sheet,{header:1}),values);
 for(const cell of Object.values(sheet).filter(v=>typeof v==='object')){
  assert.equal(cell.t,'s');assert.equal(cell.f,undefined);assert.equal(cell.l,undefined);
 }
}
assert.throws(()=>readWordMarkdown('  '),/no text/);
assert.throws(()=>readWordMarkdown('bad\u0001character'),/control/);
await assert.rejects(markdownToOffice(new File([Uint8Array.of(255)],'bad.md')),/valid UTF-8/);
await assert.rejects(csvToOffice(new File(['p,q\na\n'],'bad.csv')),/same columns/);
await assert.rejects(csvToOffice(new File(['x,x\na,b\n'],'headers.csv')),/unique/);
assert.equal(placeSlidePhoto(48,96,'Widescreen').h,7);
assert.equal(placeSlidePhoto(96,48,'Widescreen').y>0.25,true);
assert.equal(placeSlidePhoto(60,90,'Standard').h,7);
assert.throws(()=>placeSlidePhoto(96,48,'Other'),/Choose/);
await assert.rejects(prepareSlidePhoto(new File(['<svg onload="alert(1)"/>'],'wrong.svg')),/still PNG or JPEG/);
console.log('Office B29 native Word heading/bullet and literal Excel cell fixtures, bounded slide geometry and validation passed.');
