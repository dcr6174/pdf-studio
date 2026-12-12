import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import JSZip from 'jszip';
import {DOMParser} from '@xmldom/xmldom';
import {PDFDocument} from 'pdf-lib';
import {odtTextToPdf,docxChaptersToEpub,powerpointToWordHandout} from '../lib/office-b35.ts';
const parser=new DOMParser({errorHandler:()=>{throw Error('Invalid XML');}});
const proto=Object.getPrototypeOf(parser.parseFromString('<t/>','application/xml').documentElement);
if(!('children' in proto))Object.defineProperty(proto,'children',{get(){return Array.from(this.childNodes).filter(n=>n.nodeType===1);}});
for(const method of ['getAttribute','getAttributeNS']){
 const fn=proto[method],has=method==='getAttribute'?'hasAttribute':'hasAttributeNS';
 proto[method]=function(...args){return this[has](...args)?fn.apply(this,args):null;};
}
Object.assign(globalThis,{DOMParser:class {parseFromString(s,m){return parser.parseFromString(s,m);}}});
const load=async name=>new Uint8Array(await readFile(new URL('../public/samples/office-b35/'+name,import.meta.url)));
const save=async(name,value)=>{if(process.env.OFFICE_B35_OUT)await writeFile(join(process.env.OFFICE_B35_OUT,name),value);};
for(const [name,paper,orientation,margin,lists,wh] of [
 ['rehearsal','A4','Portrait',48,'Bullets',[595.27559,841.88976]],
 ['cartons','Letter','Landscape',64,'Numbers',[792,612]],
]){
 const {bytes}=await odtTextToPdf(await load(name+'.odt'),paper,orientation,margin,lists);
 await save(name+'.pdf',bytes);
 const pdf=await PDFDocument.load(bytes);
 assert.equal(pdf.getPageCount(),1);
 assert.ok(Math.abs(pdf.getPage(0).getWidth()-wh[0])<0.001);
 assert.ok(Math.abs(pdf.getPage(0).getHeight()-wh[1])<0.001);
}
for(const [name,title,lang,count] of [['volunteer','Volunteer Notes','en',2],['bilingual','Reading & cues','te-IN',1]]){
 const {bytes}=await docxChaptersToEpub(await load(name+'.docx'),title,lang);
 await save(name+'.epub',bytes);
 const z=await JSZip.loadAsync(bytes,{checkCRC32:true});
 const header=new DataView(bytes.buffer,bytes.byteOffset);
 assert.equal(header.getUint32(0,true),0x04034b50);
 assert.equal(header.getUint16(8,true),0);
 assert.equal(header.getUint16(26,true),8);
 assert.equal(header.getUint16(28,true),0);
 assert.equal(new TextDecoder().decode(bytes.slice(30,38)),'mimetype');
 assert.equal(await z.file('mimetype').async('string'),'application/epub+zip');
 const opf=parser.parseFromString(await z.file('EPUB/book.opf').async('string'),'application/xml');
 assert.equal(opf.getElementsByTagName('dc:title')[0].textContent,title);
 assert.equal(opf.getElementsByTagName('dc:language')[0].textContent,lang);
 assert.equal(opf.getElementsByTagName('itemref').length,count);
 const nav=parser.parseFromString(await z.file('EPUB/nav.xhtml').async('string'),'application/xml');
 assert.equal(nav.getElementsByTagName('nav')[0].getAttribute('epub:type'),'toc');
 assert.equal(nav.getElementsByTagName('a').length,count);
 for(const [i,a] of Array.from(nav.getElementsByTagName('a')).entries())assert.equal(a.getAttribute('href'),'chapter-'+(i+1)+'.xhtml');
 if(count===1){
  const chapter=await z.file('EPUB/chapter-1.xhtml').async('string');
  assert.match(chapter,/<em>మళ్ళీ చదవండి<\/em>/);
  assert.match(chapter,/&lt;script&gt;/);
  assert.doesNotMatch(chapter,/<script>/);
 }
}
for(const [name,mode,ordered] of [
 ['audience','Audience handout',['Slide 1: Welcome','Pick up the agenda.','Slide 2: Parking','Use Gate A.']],
 ['trainer','Include speaker notes',['Slide 1: Practice round','Work in pairs.','Speaker notes','Set timer to 5 minutes','Slide 2: Debrief','Ask for one observation.']],
]){
 const {bytes}=await powerpointToWordHandout(await load(name+'.pptx'),mode);
 await save(name+'.docx',bytes);
 const z=await JSZip.loadAsync(bytes,{checkCRC32:true});
 const word=parser.parseFromString(await z.file('word/document.xml').async('string'),'application/xml');
 assert.deepEqual(Array.from(word.getElementsByTagName('w:t'),n=>n.textContent),ordered);
 assert.equal(word.getElementsByTagName('w:drawing').length,0);
}
await assert.rejects(odtTextToPdf(await load('rehearsal.odt'),'A4','Portrait',102,'Bullets'),/24 to 96/);
await assert.rejects(docxChaptersToEpub(await load('volunteer.docx'),'Book','abc xyz'),/a language/);
await assert.rejects(powerpointToWordHandout(await load('audience.pptx'),'oops'),/Choose whether/);
async function altered(name,path,change){
 const zip=await JSZip.loadAsync(await load(name));
 zip.file(path,change(await zip.file(path).async('string')));
 return zip.generateAsync({type:'uint8array'});
}
await assert.rejects(odtTextToPdf(await altered('rehearsal.odt','content.xml',x=>'<!DOCTYPE foo>'+x),'A4','Portrait',48,'Bullets'),/DTD/);
await assert.rejects(docxChaptersToEpub(await altered('volunteer.docx','word/document.xml',x=>x.replace('Heading1','Normal')),'Book','en'),/Start the body/);
await assert.rejects(powerpointToWordHandout(await altered('trainer.pptx','ppt/slides/_rels/slide1.xml.rels',x=>x.replace('../notesSlides/notesSlide19.xml','https://example.test/notes')),'Include speaker notes'),/notes relationship/);
if(process.env.OFFICE_B35_REAL_ODT){
 const {bytes}=await odtTextToPdf(new Uint8Array(await readFile(process.env.OFFICE_B35_REAL_ODT)),'A4','Portrait',48,'Bullets');
 await save('real-pandoc.pdf',bytes);
}
console.log('PASS: B35 Office six conversion vectors, no note leakage, exact editable structure, EPUB stored mimetype and safe package links, format limits and unsupported input.');
