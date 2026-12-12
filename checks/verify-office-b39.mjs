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
import {compareWordParagraphs} from '../lib/office-b39.ts';
import {compareExcelRectangleLiterals,setPowerPointAutoAdvance} from '../lib/office-local-inspections.ts';
const load=async name=>new Uint8Array(await readFile(new URL('../public/samples/office-b39/'+name,import.meta.url)));
const emit=async(name,bytes)=>{if(process.env.B39_OFFICE_OUTPUT)await writeFile(join(process.env.B39_OFFICE_OUTPUT,name),bytes);};
const unpack=async name=>{const zip=await JSZip.loadAsync(await load(name+'.zip'));return Promise.all(Object.keys(zip.files).sort().map(n=>zip.file(n).async('uint8array')));};
const amend=async(data,path,change)=>{const zip=await JSZip.loadAsync(data);const part=zip.file(path);zip.file(path,change(await part.async('string')));return zip.generateAsync({type:'uint8array'});};
if(process.env.B39_OFFICE_OUTPUT)await mkdir(process.env.B39_OFFICE_OUTPUT,{recursive:true});

const notices=await unpack('library');
const library=await compareWordParagraphs(notices);
assert.match(library.report,/2 matching, 1 removed and 2 added/);
assert.match(library.report,/− Earlier paragraph 2: "Doors open at 09:30\."/);
assert.match(library.report,/\+ Revised paragraph 2: "Doors open at 10:00\."/);
assert.match(library.report,/\+ Revised paragraph 3: "Use the side door\."/);
assert.doesNotMatch(library.report,/Bring your library card|Library opening/);
await emit('library.txt',library.report);
assert.match((await compareWordParagraphs(notices.slice().reverse())).report,/2 matching, 2 removed and 1 added/);
const agendas=await unpack('agenda'),agenda=await compareWordParagraphs(agendas);
assert.match(agenda.report,/2 matching, 1 removed and 0 added/);
assert.match(agenda.report,/− Earlier paragraph 2: "Bring the old schedule\."/);
assert.doesNotMatch(agenda.report,/సమావేశం|Bring one notebook/);
await emit('agenda.txt',agenda.report);
assert.match((await compareWordParagraphs([agendas[0],agendas[0]])).report,/3 matching, 0 removed and 0 added/);
await assert.rejects(()=>compareWordParagraphs([agendas[0]]),/earlier DOCX/);
const unsupported=await amend(agendas[0],'word/document.xml',s=>s.replace('<w:body>','<w:body><w:tbl/>'));
const tracked=await amend(agendas[0],'word/document.xml',s=>s.replace('<w:p>','<w:p><w:ins/>'));
await assert.rejects(()=>compareWordParagraphs([unsupported,agendas[1]]),/without tables/);
await assert.rejects(()=>compareWordParagraphs([tracked,agendas[1]]),/tracked edits/);
await assert.rejects(()=>compareWordParagraphs([new Uint8Array(4),agendas[1]]),/DOCX/);

const stock=await unpack('stock'),membership=await unpack('membership');
for(const [name,files,range,expected] of [
 ['stock',stock,'B2:C4',[{cell:'B3',earlier:{type:'number',value:12},revised:{type:'number',value:14}},{cell:'C4',earlier:{type:'boolean',value:true},revised:{type:'boolean',value:false}}]],
 ['membership',membership,'A1:B2',[{cell:'B1',earlier:{type:'text',value:'సభ్యత్వం'},revised:null},{cell:'A2',earlier:{type:'text',value:'007'},revised:{type:'number',value:7}}]],
]){
 const result=await compareExcelRectangleLiterals(files,1,range);
 assert.deepEqual(JSON.parse(result.report).changes,expected);
 assert.doesNotMatch(result.report,/DO NOT EXPORT|SECOND SHEET SECRET|Checked/);
 await emit(name+'.json',result.report);
}
assert.deepEqual(JSON.parse((await compareExcelRectangleLiterals(stock,1,'H9:I10')).report).changes,[]);
await assert.rejects(()=>compareExcelRectangleLiterals(stock,1,'XFO6'),/128 columns/);
await assert.rejects(()=>compareExcelRectangleLiterals(stock,3,'A1:B1'),/not present/);
const sheetXml='xl/worksheets/sheet1.xml';
let altered=await amend(stock[1],sheetXml,s=>s.replace('<v>14</v>','<f>10+4</f><v>14</v>'));
await assert.rejects(()=>compareExcelRectangleLiterals([stock[0],altered],1,'B2:C4'),/not formulas/);
altered=await amend(stock[1],sheetXml,s=>s.replace('<v>14</v>','<f>10+4</f><v>14</v>'));
assert.deepEqual(JSON.parse((await compareExcelRectangleLiterals([stock[0],altered],1,'C2:C4')).report).changes.map(c=>c.cell),['C4']);
altered=await amend(stock[1],sheetXml,s=>s.replace('<row r="3">','<row r="3" hidden="1">'));
await assert.rejects(()=>compareExcelRectangleLiterals([stock[0],altered],1,'B2:C4'),/hidden row/);

const exhibit=await load('exhibit.pptx'),questions=await load('questions.pptx');
for(const [name,original,index,ms,click,effects] of [['exhibit',exhibit,1,5000,'Timer only',false],['questions',questions,2,0,'Allow click as well',true]]){
 const result=await setPowerPointAutoAdvance(original,index,ms,click),src=await JSZip.loadAsync(original),dest=await JSZip.loadAsync(result.bytes);
 assert.deepEqual(Object.keys(src.files).sort(),Object.keys(dest.files).sort());
 const part='ppt/slides/slide'+index+'.xml';
 for(const file of Object.keys(src.files))if(file!==part)assert.deepEqual(await src.file(file).async('uint8array'),await dest.file(file).async('uint8array'),file);
 const before=parser.parseFromString(await src.file(part).async('string'),'application/xml');
 const after=parser.parseFromString(await dest.file(part).async('string'),'application/xml');
 const ns='http://schemas.openxmlformats.org/presentationml/2006/main';
 const trans=after.getElementsByTagNameNS(ns,'transition')[0];
 assert.equal(trans.getAttribute('advTm'),ms?String(ms):null);
 assert.equal(trans.getAttribute('advClick'),ms?'0':'1');
 assert.equal(trans.getElementsByTagNameNS(ns,'fade').length,Number(effects));
 const current=before.getElementsByTagNameNS(ns,'transition')[0];
 if(current)current.parentNode.removeChild(current);
 trans.parentNode.removeChild(trans);
 assert.equal(new XMLSerializer().serializeToString(after.documentElement),new XMLSerializer().serializeToString(before.documentElement));
 await emit(name+'.pptx',new Uint8Array(result.bytes));
}
await assert.rejects(()=>setPowerPointAutoAdvance(exhibit,1,0,'Timer only'),/Allow click/);
await assert.rejects(()=>setPowerPointAutoAdvance(exhibit,1,249,'Allow click as well'),/250/);
await assert.rejects(()=>setPowerPointAutoAdvance(exhibit,3,5000,'Timer only'),/not present/);
altered=await amend(exhibit,'ppt/slides/slide1.xml',s=>s.replace('<p:sld ', '<p:sld show="0" '));
await assert.rejects(()=>setPowerPointAutoAdvance(altered,1,5000,'Timer only'),/visible slide/);
altered=await amend(exhibit,'ppt/slides/slide1.xml',s=>s.replace('</p:sld>','<p:transition/><p:transition/></p:sld>'));
await assert.rejects(()=>setPowerPointAutoAdvance(altered,1,5000,'Timer only'),/standard slide/);
const ambiguous=await JSZip.loadAsync(exhibit);ambiguous.file('../outside.txt','not valid',{createFolders:false});
altered=await ambiguous.generateAsync({type:'uint8array'});
await assert.rejects(()=>setPowerPointAutoAdvance(altered,1,5000,'Timer only'),/nonstandard|ambiguous|unsafe|Office ZIP/i);
console.log('PASS: B39 Word and Excel typed comparisons, two PPTX timer edits, exact part preservation and adverse inputs.');
