import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import JSZip from 'jszip';
import {DOMParser,XMLSerializer} from '@xmldom/xmldom';
import {setWordTableRepeatHeader,setWorksheetPrintMargins,setPowerPointPictureAltText} from '../lib/office-local-inspections.ts';
Object.assign(globalThis,{DOMParser,XMLSerializer});
const parser=new DOMParser(),proto=Object.getPrototypeOf(parser.parseFromString('<t/>','application/xml').documentElement);
if(!('children' in proto))Object.defineProperty(proto,'children',{get(){return Array.from(this.childNodes).filter(n=>n.nodeType===1);}});
if(!('firstElementChild' in proto))Object.defineProperty(proto,'firstElementChild',{get(){return this.children[0]??null;}});
const attr=proto.getAttribute;proto.getAttribute=function(name){return this.hasAttribute(name)?attr.call(this,name):null;};
const sample=async n=>new Uint8Array(await readFile(new URL('../public/samples/office-b34/'+n,import.meta.url)));
const zip=async value=>JSZip.loadAsync(value,{checkCRC32:true,createFolders:false});
const w='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
async function only(original,output,path){
 const a=await zip(original),b=await zip(output);
 assert.deepEqual(Object.keys(a.files).sort(),Object.keys(b.files).sort());
 for(const n of Object.keys(a.files))if(n!==path&&!a.files[n].dir)assert.deepEqual(await a.file(n).async('uint8array'),await b.file(n).async('uint8array'),n);
 return parser.parseFromString(await b.file(path).async('string'),'application/xml');
}
const nodes=(n,name)=>Array.from(n.getElementsByTagNameNS('*',name));
for(const [name,count] of [['training-handout.docx',2],['supplier-ledger.docx',0]]){
 const original=await sample(name),result=await setWordTableRepeatHeader(original,1,count),xml=await only(original,result.bytes,'word/document.xml');
 const [first,second]=nodes(xml,'tbl');
 assert.deepEqual(nodes(first,'tr').map(row=>nodes(row,'tblHeader')[0]?.getAttributeNS(w,'val')??null),Array.from({length:3},(_,i)=>i<count?'1':null));
 assert.equal(nodes(second,'tblHeader').length,2);
 assert.equal(nodes(first,'cantSplit').length,1);
 assert.equal(nodes(first,'t')[0].textContent,count?'Session':'Vendor');
}
await assert.rejects(setWordTableRepeatHeader(await sample('training-handout.docx'),1,4),/cannot exceed/);
await assert.rejects(setWordTableRepeatHeader(await sample('training-handout.docx'),3,1),/top-level body table/);
for(const [name,index,values,expected] of [
 ['monthly-report.xlsx',1,{left:'1.25',right:'0.40'},[1.25,.4,.75,.75,.3,.3]],
 ['packing-review.xlsx',2,{top:'0.55',bottom:'0.65',header:'0.20',footer:'0.25'},[.7,.7,.55,.65,.2,.25]]
]){
 const original=await sample(name),res=await setWorksheetPrintMargins(original,index,values),path='xl/worksheets/sheet'+index+'.xml';
 const xml=await only(original,res.bytes,path),margins=nodes(xml,'pageMargins')[0];
 assert.deepEqual(['left','right','top','bottom','header','footer'].map(k=>Number(margins.getAttribute(k))),expected);
 assert.ok(index===1?nodes(xml,'f')[0].textContent==='1+2':nodes(xml,'t')[0].textContent==='00102');
}
await assert.rejects(setWorksheetPrintMargins(await sample('packing-review.xlsx'),3,{left:'1.25'}),/visible worksheet/);
await assert.rejects(setWorksheetPrintMargins(await sample('monthly-report.xlsx'),1,{right:'10.0001'}),/0 to 10/);
await assert.rejects(setWorksheetPrintMargins(await sample('monthly-report.xlsx'),1,{right:'1e-3'}),/0 to 10/);
await assert.rejects(setWorksheetPrintMargins(await sample('monthly-report.xlsx'),1,{}),/at least one/);
for(const [name,s,i,text] of [['reservoir-proof.pptx',1,1,'Reservoir rises from 40% to 65%.'],['quarterly-proof.pptx',2,2,'Q2 & Q3 comparison: “తేడా”']]){
 const original=await sample(name),result=await setPowerPointPictureAltText(original,s,i,text),path='ppt/slides/slide'+s+'.xml';
 const xml=await only(original,result.bytes,path),figs=nodes(xml,'pic');
 assert.equal(nodes(figs[i-1],'cNvPr')[0].getAttribute('descr'),text);
 assert.equal(nodes(figs[i-1],'cNvPr')[0].getAttribute('title'),'Chart '+s+'-'+i);
 const other=i===1?2:1;
 assert.equal(nodes(figs[other-1],'cNvPr')[0].getAttribute('descr'),'Old caption '+s+'-'+other);
 assert.ok(!result.summary.includes(text));
}
await assert.rejects(setPowerPointPictureAltText(await sample('reservoir-proof.pptx'),1,3,'Good caption'),/direct picture/);
await assert.rejects(setPowerPointPictureAltText(await sample('reservoir-proof.pptx'),1,1,'A\nB'),/single-line/);
await assert.rejects(setPowerPointPictureAltText(await sample('reservoir-proof.pptx'),1,1,'😀'.repeat(241)),/240/);
const edited=await zip(await sample('reservoir-proof.pptx'));
const slide=await edited.file('ppt/slides/slide1.xml').async('string');
edited.file('ppt/slides/slide1.xml',slide.replace('<p:sld ', '<p:sld show="0" '));
await assert.rejects(setPowerPointPictureAltText(await edited.generateAsync({type:'uint8array'}),1,1,'Good caption'),/visible slide/);
await assert.rejects(setWordTableRepeatHeader(new Uint8Array(8*1024*1024+1),1,1),/8 MiB/);
console.log('PASS: six B34 Office native output vectors; all unrelated members byte-identical; bounded validation and document scope.');
