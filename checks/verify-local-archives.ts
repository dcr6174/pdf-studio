import assert from 'node:assert/strict';
import JSZip from 'jszip';
import {createZip,extractEntry,inspectZip,renameFiles} from '../lib/local-archive';

async function test(){
 const source=[new File(['Hello archive'],'café.txt'),new File([Uint8Array.of(0,255,32,128)],'bytes.bin')];
 const mixed=new File([await createZip(source.map(file=>({file,name:file.name})))],'files.zip');
 const external=await JSZip.loadAsync(await mixed.arrayBuffer(),{checkCRC32:true});
 assert.equal(await external.file('café.txt')?.async('string'),'Hello archive');
 assert.deepEqual(await external.file('bytes.bin')?.async('uint8array'),Uint8Array.of(0,255,32,128));
 const listing=await inspectZip(mixed);
 assert.deepEqual(listing.entries.map(e=>[e.name,e.size]),[['café.txt',13],['bytes.bin',4]]);
 assert.equal(await (await extractEntry(listing,listing.entries[0])).text(),'Hello archive');

 const compressed=new JSZip();
 compressed.file('notes/short.txt','a note. '.repeat(200));
 compressed.file('empty.txt','');
 const externalFile=new File([await compressed.generateAsync({type:'arraybuffer',compression:'DEFLATE'})],'compressed.zip');
 const opened=await inspectZip(externalFile);
 assert.equal(opened.entries.filter(e=>e.directory).length,1);
 const note=opened.entries.find(e=>e.name==='notes/short.txt')!;
 assert.equal(note.method,8);
 assert.equal(await (await extractEntry(opened,note)).text(),'a note. '.repeat(200));
 assert.equal((await extractEntry(opened,opened.entries.find(e=>e.name==='empty.txt')!)).size,0);

 assert.deepEqual(renameFiles(source,'Report',99).map(x=>x.name),['Report-099.txt','Report-100.bin']);
 assert.deepEqual(renameFiles([new File([],'LICENSE')],'Draft',1).map(x=>x.name),['Draft-01']);
 assert.throws(()=>renameFiles(source,'',1),/prefix/);
 await assert.rejects(createZip([{file:source[0],name:'copy.txt'},{file:source[1],name:'COPY.txt'}]),/same name/);
 await assert.rejects(inspectZip(new File(['not an archive'],'bad.zip')),/incomplete/);
 console.log('PASS: JSZip independently reads created Unicode/byte-exact ZIP; stored and deflated downloads; empty file; rename sequences; normal invalid inputs.');
}
void test().catch(e=>{console.error(e);process.exitCode=1;});
