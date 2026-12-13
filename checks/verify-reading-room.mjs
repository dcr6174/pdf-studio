import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {comics} from '../lib/reading/samples.ts';
import {searchPages,sentences,cleanLines,snippet,readingSpan,sourceSpan} from '../lib/reading/search.ts';
import {readerExtensions,pickerFormats} from '../lib/reading/formats.ts';
import {initialRecord} from '../lib/reading/model.ts';
import {readZipManifest} from '../lib/zip-manifest-compare.ts';
import JSZip from 'jszip';

const pages=[{text:'Light lighthouse LIGHT\nHouse. తెలుగు పదం'},{text:'[light] 3.14'}];
assert.deepEqual(searchPages(pages,'light').map(m=>m.page),[0,0,0,1]);
assert.equal(searchPages(pages,'Light',true,true).length,1);
assert.equal(searchPages(pages,'light',false,true).length,3);
assert.equal(searchPages(pages,'light house').length,1);
assert.equal(searchPages(pages,'తెలుగు',true,true).length,1);
assert.equal(searchPages(pages,'[light]').length,1);
assert.equal(searchPages(pages,'   ').length,0);
assert.equal(searchPages([{text:'a'.repeat(30000)}],'a').length,2000);
const raw = 'A long architec-\nture guide for cross-\nplatform readers\nwith examples.';
const flow = {text:raw,...cleanLines(raw)};
assert.equal(flow.clean,'A long architecture guide for crossplatform readers with examples.');
const [joined] = searchPages([flow],'architecture');
assert.equal(raw.slice(joined.start,joined.end),'architec-\nture');
assert.deepEqual(readingSpan(flow,joined.start,joined.end),{start:7,end:19});
assert.deepEqual(sourceSpan(flow,7,19),{start:joined.start,end:joined.end});
assert.equal(snippet(flow,joined).match,'architecture');
const phrase = {text:'Those children’s hospital volunteers drove the ferry home after dark.'};
const [ferry]=searchPages([phrase],'ferry');
assert(snippet(phrase,ferry).before.startsWith('…children’s'));
assert.equal(cleanLines('Hard stop.\nNext paragraph').clean,'Hard stop.\nNext paragraph');
const spoken='First sentence. A second! A third?';
for(const part of sentences(spoken))assert.equal(spoken.slice(part.start,part.end),part.text);
assert.equal(sentences(spoken).length,3);
assert.notEqual(initialRecord().marks,initialRecord().marks);
for(const ext of readerExtensions)assert(pickerFormats.includes('.'+ext));
const zip=new JSZip();
zip.file('../external.html','bad');
await assert.rejects(readZipManifest(await zip.generateAsync({type:'blob'})));
const sample=await readFile('public/test-fixtures/source.epub');
assert((await readZipManifest(new Blob([sample]))).entries.some(e=>e.path==='META-INF/container.xml'));
const sw=await readFile('public/sw.js','utf8');
assert(sw.includes("'/read'"));
// Exercise the installed worker's routing with the network disconnected.
const origin = 'https://pdf-studio.in';
const handlers = {};
const prepared = new Set();
for (const {slug} of comics) {
  prepared.add(origin+'/reader/'+slug+'-v2.cbz');
  prepared.add(origin+'/reader/'+slug+'-cover.webp');
}
runInNewContext(sw, {
  URL,
  self: {location:{origin},addEventListener(type,handler){handlers[type]=handler;}},
  caches: {match:async request=>prepared.has(request.url) ? request.url : undefined},
  fetch(){throw Error('Network unavailable');},
});
function route(url) {
  let result;
  handlers.fetch({request:new Request(url),respondWith(value){result=value;}});
  return result;
}
assert.equal(prepared.size,6);
for (const url of prepared) assert.equal(await route(url),url);
assert.equal(route(origin+'/reader/private.pdf'),undefined);
assert.equal(route('https://example.com/reader/tide-call.webp'),undefined);
const policy=await readFile('lib/security-headers.ts','utf8');
assert(policy.includes("connect-src 'self' blob:; form-action 'none'"));
console.log('PASS: Reader search and speech offsets, Unicode, file formats, ZIP paths, privacy and offline routing.');

await import('./verify-reader-study.mjs');
