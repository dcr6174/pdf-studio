import assert from 'node:assert/strict';
import {dataB33Cases} from '../lib/data-b33-cases.ts';
import {inventoryMarkdownHeadings,promoteCsvHeader,weightedByGroup,loadDataB33} from '../lib/data-b33.ts';
for(const c of dataB33Cases){
 const result=c.tool==='csv-promote-record-to-header'?promoteCsvHeader(c.raw,c.params[0]):c.tool==='markdown-heading-inventory-csv'?inventoryMarkdownHeadings(c.raw):weightedByGroup(c.raw,...c.params);
 assert.equal(result.output,c.output,c.slug);
}
assert.throws(()=>promoteCsvHeader('Title\nshort,wide\nx','2'),/different width/);
assert.throws(()=>promoteCsvHeader('Title\nkey,key\na,b','2'),/unique/);
assert.throws(()=>promoteCsvHeader('Title\nHeader\n"x','2'),/closed/);
assert.throws(()=>inventoryMarkdownHeadings('# Good\n~~~\n## Hidden'),/Close/);
assert.throws(()=>inventoryMarkdownHeadings('Only this'),/No supported/);
assert.throws(()=>weightedByGroup('g,v,w\na,1,-1','g','v','w'),/negative/);
assert.throws(()=>weightedByGroup('g,v,w\na,1.1234567,1','g','v','w'),/decimal/);
assert.throws(()=>weightedByGroup('g,v,w\na,1.2,1','g','w','w'),/different/);
assert.equal(weightedByGroup('g,v,w\na,9007199254740993,1','g','v','w').output.split('\n')[1],'a,1,1.000000,9007199254740993.000000');
await assert.rejects(loadDataB33(new File([new Uint8Array([255,255])],'bad.csv'),'csv-promote-record-to-header'),/UTF-8/);
console.log('Six exact B33 data outputs, long decimals, and negative/format guards passed.');
