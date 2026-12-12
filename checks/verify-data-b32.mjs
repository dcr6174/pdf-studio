import assert from 'node:assert/strict';
import {mergeJsonBranches,inlineMarkdownReferences,repairCsvHeaders} from '../lib/data-b32.ts';
import {dataB32Cases} from '../lib/data-b32-cases.ts';
import {parseReconcileCsv} from '../lib/csv-key-reconcile.ts';
for(const c of dataB32Cases){
 const result=c.tool==='json-three-way-merge'?mergeJsonBranches(...c.files):c.tool==='markdown-reference-to-inline'?inlineMarkdownReferences(c.files[0]):repairCsvHeaders(c.files[0]);
 assert.equal(result.output,c.output,c.slug);assert.equal(result.download,c.download,c.slug);
}
assert.throws(()=>mergeJsonBranches('{"x":1,"\\u0078":2}','{}','{}'),/unique/);
assert.throws(()=>mergeJsonBranches('{"n":1,}','{}','{}'),/quoted/);
assert.throws(()=>mergeJsonBranches('{"n":"\\ud800"}','{}','{}'),/Unicode/);
const merge=mergeJsonBranches('{"a":4,"arr":[1],"__proto__":{"plain":true}}','{"arr":[2],"__proto__":{"plain":true}}','{"a":4,"arr":[1],"__proto__":{"plain":true},"literal":null}');
assert.equal(merge.output,'{"arr":[2],"__proto__":{"plain":true},"literal":null}\n');
assert.equal(Object.prototype.plain,undefined);
assert.match(mergeJsonBranches('{"a":{"x":4}}','{}','{"a":{"x":5}}').output,/"\/a"/);
assert.throws(()=>mergeJsonBranches(' '.repeat(262145),'{}','{}'),/256 KiB/);
assert.throws(()=>inlineMarkdownReferences('Open [Help][x].\n[x]: javascript:alert(1)'),/HTTPS/);
assert.throws(()=>inlineMarkdownReferences('Open [Help][x].\n[x]: https://user:token@example.test/'),/credential-free/);
assert.throws(()=>inlineMarkdownReferences('Open [Help][missing].'),/matching definition/);
assert.throws(()=>inlineMarkdownReferences('Open [Help][x].\n~~~code\n[x]: https://example.test'),/Close/);
assert.throws(()=>inlineMarkdownReferences(' '.repeat(262145)),/256 KiB/);
assert.throws(()=>repairCsvHeaders('a,a\na,b,c'),/same columns/);
assert.throws(()=>repairCsvHeaders('a,a\n"one,two'),/quote/);
assert.throws(()=>parseReconcileCsv('a,a\nx,y'),/unique/);
assert.throws(()=>repairCsvHeaders(' '.repeat(2097153)),/2[ ,]?048 KiB/);
console.log('Batch 32 data: six exact examples, limits and safe failures passed');
