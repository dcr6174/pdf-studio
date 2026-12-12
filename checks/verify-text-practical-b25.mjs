import assert from 'node:assert/strict';
import {splitThread,wordsToNumber,markdownTableCsv} from '../lib/text-practical-b25.ts';
import {textPracticalB25Guides} from '../lib/text-practical-b25-guides.ts';
import {runEverydayTool} from '../lib/everyday-tools.ts';
for(const item of textPracticalB25Guides)assert.equal(await runEverydayTool(item.tool,item.input),item.expected,item.slug);
assert.equal(splitThread('19\nFirst note.\r\n\r\nNext note.'),'1/2 First note.\n\n2/2 Next note.');
assert.throws(()=>splitThread('12\nabcdefghijklmn'),/too long/);
assert.throws(()=>splitThread('10\nTiny'),/limit/);
assert.equal(wordsToNumber('ZERO\nseven hundred eighty-one trillion four hundred thousand two\nminus zero point zero zero'),'0\n781000000400002\n0.00');
for(const invalid of ['one two','one million one million','one hundred and','one-hundred','negative','one point twenty','one thousand and one hundred','two rupees'])
 assert.throws(()=>wordsToNumber(invalid),/Line 1/);
assert.throws(()=>wordsToNumber('one\n\ntwo'),/Line 2/);
for(const marked of ['=1+1','+run','-go','@call'])assert.throws(()=>markdownTableCsv('| Item |\n| --- |\n| '+marked+' |'),/formula/);
assert.throws(()=>markdownTableCsv('| A | B |\n| --- | --- |\n| X |'),/match/);
assert.throws(()=>markdownTableCsv('| A |\n| -- |\n| X |'),/separator/);
console.log('PASS B25 text: 6 worked examples, exact decimal grammar, part numbering and formula rejection.');
