import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {parseReconcileCsv} from '../lib/csv-key-reconcile.ts';
import {compareCsvFields,sharedCsvFields} from '../lib/csv-field-compare.ts';
import {compareZipManifests,readZipManifest,zipManifestLimits} from '../lib/zip-manifest-compare.ts';
import {csvFieldGuides,zipManifestGuides} from '../lib/local-comparisons-info.ts';

const counts=(r:{changed:number;unchanged:number;removed:number;added:number})=>`${r.changed} changed · ${r.unchanged} unchanged · ${r.removed} removed · ${r.added} added`;
for(const g of csvFieldGuides){
 const a=parseReconcileCsv(g.reference),b=parseReconcileCsv(g.candidate),ka=a.headers.indexOf(g.keyA),kb=b.headers.indexOf(g.keyB);
 const r=compareCsvFields(a,ka,b,kb,'fields' in g?g.fields:sharedCsvFields(a,ka,b,kb));
 assert.equal(counts(r),g.expected);
 assert.deepEqual(r.differences,g.sample==='Catalog refresh'?[
  {kind:'Changed',referenceRecord:2,candidateRecord:3,changedFieldNumbers:[1]},{kind:'Added',referenceRecord:null,candidateRecord:4,changedFieldNumbers:[]}
 ]:[
  {kind:'Changed',referenceRecord:1,candidateRecord:2,changedFieldNumbers:[1]},{kind:'Removed',referenceRecord:3,candidateRecord:null,changedFieldNumbers:[]}
 ]);
 for(const s of ['12.50','\u0c38\u0c39\u0c3e\u0c2f\u0c02','approved'])assert.equal(JSON.stringify(r).includes(s),false);
}
const csv=(s:string)=>parseReconcileCsv(s);
assert.throws(()=>compareCsvFields(csv('id,value\nsecret,old\nsecret,new'),0,csv('id,value\nsecret,old'),0,['value']),/records 1 and 2/);
assert.throws(()=>compareCsvFields(csv('id,value\n ,old'),0,csv('id,value'),0,['value']),/nonblank ID/);
assert.throws(()=>compareCsvFields(csv('id,value'),0,csv('key,values'),0,['value']),/shared field/);
assert.throws(()=>compareCsvFields(csv('id,value'),-1,csv('id,value'),0,['value']),/Reference ID/i);
const exact=compareCsvFields(csv('id,val\n001,"line\n1"\n1,1.00'),0,csv('id,val\n1,1\n001,"line\n1"'),0,['val']);
assert.deepEqual(exact.changedByColumn,[{field:'val',changedRecords:1}]);
assert.deepEqual(exact.differences,[{kind:'Changed',referenceRecord:2,candidateRecord:1,changedFieldNumbers:[1]}]);

function archive(entries:readonly (readonly [string,string])[],compressed=false,folder=false){
 return Buffer.from(execFileSync('python3',['-c',`
import sys, json, warnings, zipfile, io
entries,compressed,folder = json.loads(sys.argv[1])
warnings.filterwarnings("ignore",category=UserWarning)
out = io.BytesIO()
with zipfile.ZipFile(out,"w",zipfile.ZIP_DEFLATED if compressed else zipfile.ZIP_STORED) as z:
    z.comment = b"independent archive fixture"
    if folder: z.writestr("docs/", b"")
    for path,value in entries: z.writestr(path,value.encode("utf-8"))
sys.stdout.buffer.write(out.getvalue())
`,JSON.stringify([entries,compressed,folder])]));
}
const manifest=(b:Buffer)=>readZipManifest(new Blob([Uint8Array.from(b)]));
for(const g of zipManifestGuides){
 const a=await manifest(archive(g.reference,false,true)),b=await manifest(archive(g.candidate,true));
 const r=compareZipManifests(a,b);
 assert.equal(a.ignoredDirectories,1);
 assert.equal(counts(r),g.expected);
 assert.deepEqual(r.differences.map(d=>[d.path,d.kind]),g.sample==='Documentation release'?
  [['docs/api.txt','Changed'],['docs/faq.txt','Added'],['docs/legacy.txt','Removed']]:[['draft/summary.txt','Removed'],['review/summary.txt','Added']]);
 if(g.sample==='Documentation release'){
  assert.equal(r.differences[0].reference?.bytes,2);assert.equal(r.differences[0].candidate?.bytes,2);
  assert.equal(r.differences[0].reference?.crc32,'6962ccb5');assert.equal(r.differences[0].candidate?.crc32,'f06b9d0f');
 }
}
const utf=archive([['తెలుగు.txt','Hi'],['Folder/Letter.txt','one']]),original=await manifest(utf);
assert.equal(original.entries[0].path,'తెలుగు.txt');
const EOCD=utf.lastIndexOf(Buffer.from([0x50,0x4b,5,6])),dir=utf.readUInt32LE(EOCD+16);
function alter(edit:(copy:Buffer)=>void){const copy=Buffer.from(utf);edit(copy);return copy;}
for(const [bad,message] of [
 [utf.subarray(0,-1),/end record/],
 [alter(b=>b.writeUInt16LE(1,EOCD+4)),/split ZIPs/],
 [alter(b=>b.writeUInt32LE(0xffffffff,EOCD+16)),/ZIP64/],
 [alter(b=>{b.writeUInt16LE(4001,EOCD+8);b.writeUInt16LE(4001,EOCD+10);}),/4,000 entries/],
 [alter(b=>b.writeUInt16LE(0x801,dir+8)),/Encrypted/],
 [alter(b=>b.writeUInt16LE(0,dir+8)),/unsupported filename encoding/],
 [alter(b=>b.writeUInt16LE(65000,dir+28)),/Invalid name/],
 [archive([['../unsafe.txt','a']]),/Noncanonical path/],
 [archive([['same.txt','a'],['same.txt','b']]),/Duplicate filename/]
] as const)await assert.rejects(manifest(bad),message);
const changedPayload=alter(b=>{b[30+b.readUInt16LE(26)+b.readUInt16LE(28)]^=0xff;});
assert.equal(compareZipManifests(original,await manifest(changedPayload)).unchanged,2,'A manifest must not claim to verify payload data.');
const calls:Array<[number,number|undefined]>=[];
const long=archive([['big.txt','x'.repeat(130000)]]);
const cap={size:long.length,slice(start:number,end?:number){calls.push([start,end]);return new Blob([Uint8Array.from(long.subarray(start,end))]);}} as Blob;
await readZipManifest(cap);
assert.equal(calls.length,2);
assert.equal((calls[0][1]??long.length)-calls[0][0],65557);
assert.ok(calls[1][1]!-calls[1][0]<zipManifestLimits.maxDirectory);
console.log('CSV field and ZIP manifest comparisons: four worked guides, independent Python ZIP fixtures, privacy and malformed/capped input checks passed.');
