import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import JSZip from 'jszip';
import {DOMParser,XMLSerializer} from '@xmldom/xmldom';
const parser=new DOMParser({errorHandler:()=>{throw Error('Invalid XML');}});
const proto=Object.getPrototypeOf(parser.parseFromString('<t/>','application/xml').documentElement);
if(!('children' in proto))Object.defineProperty(proto,'children',{get(){return Array.from(this.childNodes).filter(n=>n.nodeType===1);}});
for(const method of ['getAttribute','getAttributeNS']){
 const fn=proto[method],has=method==='getAttribute'?'hasAttribute':'hasAttributeNS';
 proto[method]=function(...args){return this[has](...args)?fn.apply(this,args):null;};
}
Object.assign(globalThis,{DOMParser:class {parseFromString(s,m){return parser.parseFromString(s,m);}},XMLSerializer});
import {setWordParagraphAlignment,setExcelPrintGridlines,setPowerPointMasterShapes} from '../lib/office-local-inspections.ts';
const load=async name=>new Uint8Array(await readFile(new URL('../public/samples/office-b43/'+name,import.meta.url)));
const amend=async(data,path,change)=>{const zip=await JSZip.loadAsync(data),part=zip.file(path);zip.file(path,change(await part.async('string')));return zip.generateAsync({type:'uint8array'});};
const xml=async(data,path)=>(await JSZip.loadAsync(data)).file(path).async('string');
if(process.env.B43_OFFICE_OUTPUT)await mkdir(process.env.B43_OFFICE_OUTPUT,{recursive:true});
const ww='word/document.xml',xs='xl/worksheets/sheet2.xml',ps='ppt/slides/slide2.xml';
const samples=[
 ['program.docx',setWordParagraphAlignment,3,'Center',ww,/<w:jc w:val="center"\s*\/>/u],
 ['template.docx',setWordParagraphAlignment,3,'Inherit from style',ww,/మా ఊరి కార్యక్రమం/u],
 ['checklist.xlsx',setExcelPrintGridlines,2,'Print gridlines',xs,/<printOptions gridLinesSet="1" gridLines="1"\s*\/>/u],
 ['invoice.xlsx',setExcelPrintGridlines,2,'Do not print gridlines',xs,/<printOptions[^>]+gridLines="0"/u],
 ['photo.pptx',setPowerPointMasterShapes,2,'Hide master artwork',ps,/<p:sld\b[^>]+showMasterSp="0"/u],
 ['rebrand.pptx',setPowerPointMasterShapes,2,'Show master artwork',ps,/<p:sld\b[^>]+showMasterSp="1"/u],
];
for(const [name,apply,index,mode,path,re] of samples){
 const bytes=await load(name),result=await apply(bytes,index,mode),xmlText=await xml(result.bytes,path);
 assert.match(xmlText,re,name);
 if(name==='template.docx')assert.doesNotMatch(xmlText,/<w:jc/u);
 if(process.env.B43_OFFICE_OUTPUT)await writeFile(join(process.env.B43_OFFICE_OUTPUT,name),new Uint8Array(result.bytes));
}
const [word,sheet,deck]=await Promise.all([load('program.docx'),load('invoice.xlsx'),load('photo.pptx')]);
assert.match(await xml((await setWordParagraphAlignment(word,2,'Right')).bytes,ww),/<w:jc w:val="right"\s*\/>/u);
await assert.rejects(()=>setWordParagraphAlignment(word,3,'Inherit from style'),/no direct/);
await assert.rejects(()=>setWordParagraphAlignment(word,50,'Center'),/existing top-level/);
await assert.rejects(()=>setWordParagraphAlignment(word,3,'constructor'),/Choose a paragraph alignment/);
const dup=await amend(sheet,xs,s=>s.replace(/(<printOptions[^>]*\/>)/u,'$1$1'));
await assert.rejects(()=>setExcelPrintGridlines(dup,2,'Print gridlines'),/Duplicate or alternate/);
await assert.rejects(()=>setExcelPrintGridlines(sheet,3,'Do not print gridlines'),/visible worksheet/);
await assert.rejects(()=>setPowerPointMasterShapes(deck,4,'Hide master artwork'),/exists in deck order/);
await assert.rejects(()=>setPowerPointMasterShapes(new Uint8Array([1,2,3]),1,'Show master artwork'));
console.log('PASS B43 Office: six worked files, scoped native settings, absent/duplicate/hidden guards');
