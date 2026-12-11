import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {DOMParser} from '@xmldom/xmldom';
import JSZip from 'jszip';
import {marked} from 'marked';
import {convertDocxToMarkdown} from '../lib/docx-markdown.ts';
import {docxMarkdownGuides} from '../lib/docx-markdown-guides.ts';

const proto=Object.getPrototypeOf(new DOMParser().parseFromString('<x/>','application/xml').documentElement);
Object.defineProperty(proto,'children',{get(){return Array.from(this.childNodes).filter(x=>x.nodeType===1);}});
const unqualified=proto.getAttribute;
Object.defineProperty(proto,'getAttribute',{value:function(name){return this.hasAttribute(name)?unqualified.call(this,name):null;}});
const original=proto.getAttributeNS;
Object.defineProperty(proto,'getAttributeNS',{value:function(ns,name){return this.hasAttributeNS(ns,name)?original.call(this,ns,name):null;}});
globalThis.DOMParser=DOMParser;
const fixture=async i=>readFile(new URL('../public'+docxMarkdownGuides[i].sampleAsset,import.meta.url));
for(const [i,guide] of docxMarkdownGuides.entries()){
 const data=await convertDocxToMarkdown(await fixture(i));
 assert.equal(data.markdown,guide.expected,guide.slug);
 const html=marked(data.markdown);
 if(i===0){assert.match(html,/<td>Sealed kits<\/td>\s*<td>12<\/td>/);assert.match(html,/08&#58;30/);}
 else{assert.match(html,/<h2>Room reset<\/h2>/);assert.match(html,/café/);}
}
const altered=async transform=>{
 const zip=await JSZip.loadAsync(await fixture(0)),part='word/document.xml';
 zip.file(part,transform(await zip.file(part).async('string')));
 return zip.generateAsync({type:'uint8array',compression:'DEFLATE'});
};
const literal=await convertDocxToMarkdown(await altered(s=>s.replace('Numbers confirmed.','తెలుగు | &lt;img src=x&gt; [see](https://example.test)')));
const html=marked(literal.markdown);
assert.match(html,/తెలుగు \| &lt;img src=x&gt;/);
assert.doesNotMatch(html,/<img|<a /);
await assert.rejects(async()=>convertDocxToMarkdown(await altered(s=>s.replace(/<w:tblHeader\s*\/>/,'<w:tblHeader w:val="false"/>'))),/first row/);
await assert.rejects(async()=>convertDocxToMarkdown(await altered(s=>s.replace('<w:rPr>','<w:rPr><w:vanish/>'))),/hidden/);
await assert.rejects(async()=>convertDocxToMarkdown(await altered(s=>s.replace('<w:t xml:space="preserve">Numbers confirmed.</w:t>','<w:instrText>field</w:instrText>'))),/Unsupported Word runs/);
await assert.rejects(async()=>convertDocxToMarkdown(await altered(s=>s.replace('<w:t xml:space="preserve">Numbers confirmed.</w:t>','<w:t>'+('x'.repeat(2*1024*1024))+'</w:t>'))),/2 MiB/);
await assert.rejects(()=>convertDocxToMarkdown(new TextEncoder().encode('not a ZIP')),/unencrypted DOCX/);
console.log('PASS DOCX→Markdown: exact two guide assets, Markdown renderer round-trip, Unicode/escaping, header/hidden/field checks and XML bounds.');
