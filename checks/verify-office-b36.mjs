import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import JSZip from 'jszip';
import {DOMParser} from '@xmldom/xmldom';
import {odsToTypedXlsx,odpTextToPptx,odtToEditableWord} from "../lib/office-b36.ts";
const parser=new DOMParser({errorHandler:()=>{throw Error('Invalid XML');}});
const proto=Object.getPrototypeOf(parser.parseFromString('<t/>','application/xml').documentElement);
if(!('children' in proto))Object.defineProperty(proto,'children',{get(){return Array.from(this.childNodes).filter(n=>n.nodeType===1);}});
for(const method of ['getAttribute','getAttributeNS']){
 const fn=proto[method],has=method==='getAttribute'?'hasAttribute':'hasAttributeNS';
 proto[method]=function(...args){return this[has](...args)?fn.apply(this,args):null;};
}
Object.assign(globalThis,{DOMParser:class {parseFromString(s,m){return parser.parseFromString(s,m);}}});
const fixtures=new URL('../public/samples/office-b36/',import.meta.url);
const load=async n=>new Uint8Array(await readFile(new URL(n,fixtures)));
const lanes=[
 [odsToTypedXlsx,'xlsx',['market.ods','lab.ods']],
 [odpTextToPptx,'pptx',['handover.odp','orient.odp']],
 [odtToEditableWord,'docx',['welcome.odt','packing.odt']],
];
for(const [fn,ext,files] of lanes){
 for(const f of files){
  const {bytes,summary}=await fn(await load(f));
  const zip=await JSZip.loadAsync(bytes,{checkCRC32:true});
  assert.ok(zip.file('[Content_Types].xml'));
  assert.match(summary,/editable/);
  if(process.env.OFFICE_B36_OUT)await writeFile(join(process.env.OFFICE_B36_OUT,f.replace(/\.[a-z]+$/,'.'+ext)),bytes);
 }
 await assert.rejects(fn(new Uint8Array([1,2,3])),/ZIP/i);
}
async function change(f,edit,part='content.xml'){
 const z=await JSZip.loadAsync(await load(f));
 const x=await z.file(part).async('string');
 z.file(part,edit(x));
 return z.generateAsync({type:'uint8array'});
}
await assert.rejects(odsToTypedXlsx(await change('lab.ods',x=>x.replace('office:value-type="percentage"','table:formula="of:=1+2" office:value-type="percentage"'))),/Formulas/);
await assert.rejects(odsToTypedXlsx(await change('lab.ods',x=>x.replace('table:number-rows-repeated="2"','table:number-rows-repeated="5000"'))),/2,000/);
await assert.rejects(odsToTypedXlsx(await change('market.ods',x=>x.replace('table:name="Returns"','table:name="orders"'))),/Sheet names/);
await assert.rejects(odpTextToPptx(await change('orient.odp',x=>x.replace('</draw:text-box>','</draw:text-box><draw:image/>'))),/text boxes/);
await assert.rejects(odtToEditableWord(await change('welcome.odt',x=>x.replace('team.</text:p>','<text:a>team.</text:a></text:p>'))),/Fields, links/);
await assert.rejects(odtToEditableWord(await change('welcome.odt',x=>x.replace(/<\?xml[^?]+\?>/,'<!DOCTYPE doc []>'))),/DTD/);
await assert.rejects(odtToEditableWord(await load('lab.ods')),/matching unencrypted/);
const hidden=await JSZip.loadAsync(await load('market.ods'));
hidden.file('styles.xml','<office:document-styles xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0"><office:styles><style:style style:name="invisible" style:family="table"><style:table-properties table:display="0"/></style:style></office:styles></office:document-styles>');
hidden.file('content.xml',(await hidden.file('content.xml').async('string')).replace('table:name="Returns"','table:name="Returns" table:style-name="invisible"'));
await assert.rejects(odsToTypedXlsx(await hidden.generateAsync({type:'uint8array'})),/Hidden ODS sheets/);
if(process.env.OFFICE_B36_NATIVE_ODT){
 const result=await odtToEditableWord(new Uint8Array(await readFile(process.env.OFFICE_B36_NATIVE_ODT)));
 const z=await JSZip.loadAsync(result.bytes);
 const out=await z.file('word/document.xml').async('string');
 assert.match(out,/Native Writer Hand-off/);
 assert.match(out,/confirmed in Word/);
}
console.log('PASS B36 Office engine, all six checked workflows plus malformed, unsafe-shape and bound guards.');
