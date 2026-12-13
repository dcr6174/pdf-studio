import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import JSZip from 'jszip';
import {DOMParser} from '@xmldom/xmldom';
const parser=new DOMParser({errorHandler:()=>{throw Error('Invalid XML');}});
const proto=Object.getPrototypeOf(parser.parseFromString('<t/>','application/xml').documentElement);
if(!('children' in proto))Object.defineProperty(proto,'children',{get(){return Array.from(this.childNodes).filter(n=>n.nodeType===1);}});
for(const method of ['getAttribute','getAttributeNS']){
 const fn=proto[method],has=method==='getAttribute'?'hasAttribute':'hasAttributeNS';
 proto[method]=function(...args){return this[has](...args)?fn.apply(this,args):null;};
}
globalThis.DOMParser??=class {parseFromString(s,m){return parser.parseFromString(s,m);}};
import {wordToEditableOdt,excelToEditableOds,powerPointToEditableOdp,b44Mime} from '../lib/office-b44.ts';
const load=async name=>new Uint8Array(await readFile(new URL('../public/samples/office-b44/'+name,import.meta.url)));
const sample=[
 ['handoff.docx',wordToEditableOdt,'text','odt',/పరికరాల<text:s text:c="1"\/>జాబితా/u],
 ['catalogue.docx',wordToEditableOdt,'text','odt',/<text:tab\/>Aisle/u],
 ['intake.xlsx',excelToEditableOds,'spreadsheet','ods',/office:boolean-value="true"/u],
 ['rooms.xlsx',excelToEditableOds,'spreadsheet','ods',/=not<text:s text:c="1"\/>an/u],
 ['meeting.pptx',powerPointToEditableOdp,'presentation','odp',/draw:name="Slide 3"/u],
 ['training.pptx',powerPointToEditableOdp,'presentation','odp',/తెలుగు/u],
];
if(process.env.B44_OFFICE_OUTPUT)await mkdir(process.env.B44_OFFICE_OUTPUT,{recursive:true});
for(const [name,apply,type,extension,expect] of sample){
 const {bytes,summary}=await apply(await load(name));
 assert.ok(summary.startsWith('2 editable')||type==='text'||name==='rooms.xlsx',summary);
 const header=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 assert.equal(header.getUint32(0,true),0x04034b50);assert.equal(header.getUint16(8,true),0);
 assert.equal(header.getUint16(26,true),8);assert.equal(header.getUint16(28,true),0);
 assert.equal(new TextDecoder().decode(bytes.slice(30,38)),'mimetype');
 const zip=await JSZip.loadAsync(bytes,{checkCRC32:true});
 assert.equal(Object.values(zip.files)[0].name,'mimetype');
 assert.equal(await zip.file('mimetype').async('string'),b44Mime(type));
 const contents=await zip.file('content.xml').async('string');
 assert.match(contents,expect,name);
 assert.doesNotMatch(contents,/Do not<text:s|table:formula=|xlink:href=/u,name);
 assert.ok(zip.file('META-INF/manifest.xml'));
 if(process.env.B44_OFFICE_OUTPUT)await writeFile(join(process.env.B44_OFFICE_OUTPUT,name.split('.')[0]+'.'+extension),bytes);
}
const replace=async(data,name,mutate)=>{
 const zip=await JSZip.loadAsync(data);zip.file(name,mutate(await zip.file(name).async('string')));
 return zip.generateAsync({type:'uint8array'});
};
for(const [apply,name,part,mod,re] of [
 [wordToEditableOdt,'catalogue.docx','word/document.xml',s=>s.replace('</w:body>','<w:tbl/></w:body>'),/tables/u],
 [wordToEditableOdt,'catalogue.docx','word/document.xml',s=>s.replace('<w:body>','<w:body><w:p><w:ins><w:r><w:t>Tracked</w:t></w:r></w:ins></w:p>'),/tracked/u],
 [wordToEditableOdt,'catalogue.docx','word/styles.xml',s=>s.replace('</w:styles>','<w:docDefaults><w:rPrDefault><w:rPr><w:vanish/></w:rPr></w:rPrDefault></w:docDefaults></w:styles>'),/document defaults/u],
 [wordToEditableOdt,'catalogue.docx','word/styles.xml',s=>s.replace(/(<w:style[^>]+w:styleId="Heading1"(?=[ >])[\s\S]*?)(<\/w:style>)/u,'$1<w:rPr><w:webHidden/></w:rPr>$2'),/inherited hidden/u],
 [excelToEditableOds,'rooms.xlsx','xl/worksheets/sheet1.xml',s=>s.replace('<v>-2.75</v>','<f>1+1</f><v>2</v>'),/formulas/u],
 [excelToEditableOds,'rooms.xlsx','xl/worksheets/sheet1.xml',s=>s.replace('<row r="4">','<row r="4" hidden="1">'),/Unhide/u],
 [excelToEditableOds,'rooms.xlsx','xl/worksheets/sheet1.xml',s=>s.replace('<row r="4">','<row r="4" ht="0">'),/Unhide worksheet rows/u],
 [excelToEditableOds,'rooms.xlsx','xl/worksheets/sheet1.xml',s=>s.replace('<sheetData>','<cols><col min="1" max="1" width="0"/></cols><sheetData>'),/Unhide worksheet columns/u],
 [excelToEditableOds,'rooms.xlsx','xl/worksheets/sheet1.xml',s=>s.replace('defaultRowHeight="15"','defaultRowHeight="0"'),/Unhide default/u],
 [powerPointToEditableOdp,'training.pptx','ppt/slides/slide1.xml',s=>s.replace('Café training','Z'.repeat(65)),/layout limit/u],
]){
 const input=await replace(await load(name),part,mod);
 await assert.rejects(()=>apply(input),re);
}
if(process.env.B44_OFFICE_OUTPUT){
 const layoutStress=await replace(await load('training.pptx'),'ppt/slides/slide1.xml',xml=>xml.replace(/<a:p><a:r><a:t>Guide: తెలుగు<\/a:t><\/a:r><\/a:p><a:p><a:r><a:t>Use &lt;labels&gt; &amp; examples<\/a:t><\/a:r><\/a:p>/u,body=>{
  assert.ok(body);
  return Array.from({length:10},(_,i)=>'<a:p><a:r><a:t>'+('WWWWWWWWWW '.repeat(10))+(i===9?'ENDTOKEN':'')+'</a:t></a:r></a:p>').join('');
 }));
 const r=await powerPointToEditableOdp(layoutStress),z=await JSZip.loadAsync(r.bytes);
 assert.match(await z.file('content.xml').async('string'),/style:shrink-to-fit="true"[^]*ENDTOKEN/u);
 await writeFile(join(process.env.B44_OFFICE_OUTPUT,'overflow.odp'),r.bytes);
}
await assert.rejects(()=>excelToEditableOds(new Uint8Array(8*1024*1024+1)),/8 MiB/u);
await assert.rejects(()=>powerPointToEditableOdp(new Uint8Array([0])),/standard, unencrypted/u);
console.log('PASS B44 Office native package, six worked files, data/visibility bounds and independent conversion input.');
