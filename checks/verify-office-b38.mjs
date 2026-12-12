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
import {combineWordBodies} from '../lib/office-b38.ts';
import {excelExpandMergedLabelsCsv,replacePowerPointPresenterNotes} from '../lib/office-local-inspections.ts';
const load=async n=>new Uint8Array(await readFile(new URL('../public/samples/office-b38/'+n,import.meta.url)));
const emit=async(name,bytes)=>{if(process.env.B38_OFFICE_OUTPUT)await writeFile(join(process.env.B38_OFFICE_OUTPUT,name),bytes);};
const unpack=async name=>{const zip=await JSZip.loadAsync(await load(name+'.zip'));return Promise.all(Object.keys(zip.files).map(n=>zip.file(n).async('uint8array')));};
const amend=async (data,path,change)=>{const z=await JSZip.loadAsync(data);z.file(path,change(await z.file(path).async('string')));return z.generateAsync({type:'uint8array'});};
if(process.env.B38_OFFICE_OUTPUT)await mkdir(process.env.B38_OFFICE_OUTPUT,{recursive:true});
for(const [bin,newPage] of [['handover',true],['club',false]]){
 const docs=await unpack(bin),result=await combineWordBodies(docs,newPage);
 assert.match(result.summary,new RegExp('^'+docs.length+' Word sources'));
 await emit(bin+'.docx',result.bytes);
 await assert.rejects(()=>combineWordBodies([docs[0]],newPage),/two to five/);
 const withTable=await amend(docs[0],'word/document.xml',s=>s.replace('<w:sectPr/>','<w:tbl/><w:sectPr/>'));
 await assert.rejects(()=>combineWordBodies([withTable,docs[1]],newPage),/without tables/);
}
const enrolment=await load('enrolment.xlsx'),supplies=await load('supplies.xlsx');
for(const [bin,source,range,lines] of [
 ['enrolment',enrolment,'B2:D4',['"Morning, lab","Morning, lab",Room','Adults,Children,TRUE','15,4,Hall 1']],
 ['supplies',supplies,'A1:C2',["'@Items,-4,సభ్యత్వం","'@Items,5,FALSE"]],
]){
 const result=await excelExpandMergedLabelsCsv(source,1,range);
 assert.equal(result.csv,lines.join('\r\n')+'\r\n');
 await emit(bin+'.csv',result.csv);
}
await assert.rejects(()=>excelExpandMergedLabelsCsv(enrolment,1,'C2:D4'),/cuts a merged range/);
await assert.rejects(()=>excelExpandMergedLabelsCsv(enrolment,1,'B3:D4'),/at least one complete/);
const worksheet='xl/worksheets/sheet1.xml';
const hidden=await amend(enrolment,worksheet,s=>s.replace('<row r="3">','<row r="3" hidden="1">'));
await assert.rejects(()=>excelExpandMergedLabelsCsv(hidden,1,'B2:D4'),/hidden row/i);
const formula=await amend(enrolment,worksheet,s=>s.replace('<v>15</v>','<f>1+14</f><v>15</v>'));
await assert.rejects(()=>excelExpandMergedLabelsCsv(formula,1,'B2:D4'),/formulas/i);
for(const [bin,index,notes] of [['orientation',1,'Welcome the group.\nPause for questions.'],['briefing',3,'ధన్యవాదాలు\nShare A & B after the meeting.']]){
 const orig=await load(bin+'.pptx'),result=await replacePowerPointPresenterNotes(orig,index,notes);
 assert.match(result.summary,/Other slides, art and notes are unchanged/);
 const out=await JSZip.loadAsync(result.bytes),src=await JSZip.loadAsync(orig);
 const edited='ppt/notesSlides/notesSlide'+index+'.xml';
 assert.ok(src.file(edited));
 for(const path of Object.keys(src.files).filter(k=>src.file(k)&&k!==edited))
   assert.deepEqual(await src.file(path).async('uint8array'),await out.file(path).async('uint8array'),path);
 await emit(bin+'.pptx',new Uint8Array(result.bytes));
 const bad=await amend(orig,'ppt/notesSlides/_rels/notesSlide'+index+'.xml.rels',s=>s.replace('../slides/slide'+index+'.xml','../slides/slide2.xml'));
 await assert.rejects(()=>replacePowerPointPresenterNotes(bad,index,notes),/link back/);
 await assert.rejects(()=>replacePowerPointPresenterNotes(orig,index,''),/plain presenter text/);
 const hide=await amend(orig,'ppt/slides/slide'+index+'.xml',s=>s.replace('<p:sld ','<p:sld show="0" '));
 await assert.rejects(()=>replacePowerPointPresenterNotes(hide,index,notes),/visible slide/);
}
console.log('B38 Office: six worked native vectors and supported-scope refusals passed.');
