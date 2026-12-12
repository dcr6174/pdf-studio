import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {csvGroupCarryForward,csvToXmlRecords,dotenvKeyParity,readDataB30} from '../lib/data-b30.ts';
const cases=JSON.parse(readFileSync(new URL('./data-b30-cases.json',import.meta.url),'utf8'));
for(const row of cases){
 const output=row.tool==='dotenv-key-parity'?dotenvKeyParity(row.first,row.second):row.tool==='csv-group-carry-forward'?csvGroupCarryForward(row.first,row.key,row.value):csvToXmlRecords(row.first);
 assert.equal(output,typeof row.expected==='string'?row.expected:JSON.stringify(row.expected,null,2)+'\n');
 assert(!output.includes('B30_VALUE_SENTINEL')&&!output.includes('private.invalid'));
}
assert.throws(()=>dotenvKeyParity('NAME="first\nNAME=second','NAME=OK'),/Reference line 1/);
assert.throws(()=>dotenvKeyParity('# comment','A=1'),/at least one/);
assert.throws(()=>dotenvKeyParity('A='+'x'.repeat(128*1024),'A=1'),/128 KiB/);
assert.throws(()=>csvGroupCarryForward('k,v\nA,','k','k'),/different columns/);
assert.throws(()=>csvGroupCarryForward('k,v\n,value','k','v'),/nonblank group key/);
assert.throws(()=>csvGroupCarryForward('k,v\na,'+'q'.repeat(4000)+'\n'+'a,\n'.repeat(1100),'k','v'),/result exceeds 4 MiB/);
assert.throws(()=>csvToXmlRecords('x\n\u000c'),/cannot represent/);
assert.throws(()=>csvToXmlRecords('x,y\n"no close,z'),/quote was not closed/);
assert.throws(()=>csvToXmlRecords('x\n'+'a\n'.repeat(10001)),/10,000/);
assert.match(csvToXmlRecords('x\n"<red>&\r\nz"'), /&lt;red&gt;&amp;&#13;\nz/);
assert.match(csvToXmlRecords('"a\tb"\nvalue'), /name="a&#9;b"/);
await assert.rejects(readDataB30(new File([new Uint8Array([0xff])],'bad.csv'),'csv-to-xml-records'),/UTF-8/);
console.log('B30 data: 6 exact worked outputs and negative/size/privacy cases passed');
