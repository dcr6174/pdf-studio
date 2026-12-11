import assert from 'node:assert/strict';
import {runEverydayTool as run} from '../lib/everyday-tools.ts';
import {textReviewBatch09Guides as guides} from '../lib/text-review-batch09-guides.ts';
assert.equal(guides.length,6);
assert.equal(new Set(guides.map(g=>g.slug)).size,6);
for(const tool of new Set(guides.map(g=>g.tool)))assert.equal(guides.filter(g=>g.tool===tool).length,2);
for(const g of guides)assert.equal(await run(g.tool,g.input),g.expected,g.slug);
for(const seed of [1,2,3,10,254,2147483648,4294967295]){
 const rows=['a','a','é','','b','  ','కవి','🧹'];
 const source=[seed,...rows,''].join('\r\n');
 const actual=await run('shuffle-lines',source);
 assert.ok(actual.endsWith('\n'));
 assert.deepEqual(actual.split('\n').slice(0,-1).sort(),rows.slice().sort());
 assert.equal(await run('shuffle-lines',source),actual);
}
await assert.rejects(()=>run('shuffle-lines','0\na\nb'),/whole-number seed/);
await assert.rejects(()=>run('shuffle-lines','1\none'),/2 to 5,000/);
await assert.rejects(()=>run('shuffle-lines','1\n'+Array(5001).fill('x').join('\n')),/2 to 5,000/);
const heading=s=>run('markdown-heading-depth-audit',s).then(JSON.parse);
assert.deepEqual(await heading('# first\n    #### nested code\n> ### quoted\n ## second\n#### fourth'),{headings:3,skips:[{line:5,previous:2,current:4}],omitted:0});
await assert.rejects(()=>heading('First\n===== \n#### ###'),/nonempty # heading/);
assert.equal((await heading(Array(160).fill('# first\n### jump').join('\n'))).omitted,10);
const coverage=s=>run('glossary-coverage',s).then(JSON.parse);
await assert.rejects(()=>coverage('x.y\n---\nx.y'),/distinct terms/);
await assert.rejects(()=>coverage('Same\nsame\n---\nsame'),/distinct terms/);
await assert.rejects(()=>coverage('term\n---\n'),/then the text/);
assert.deepEqual(await coverage('tea\na-b\n---\ntea Tea teacup tea_thing\na-b a-bc'),{terms:[{term:'tea',count:2,lines:[1]},{term:'a-b',count:1,lines:[2]}],missing:[]});
assert.equal((await coverage('term\n---\n'+Array(21).fill('term').join('\n'))).terms[0].lines.length,20);
console.log('PASS: six original text guides and seeded permutation, audit boundary, Unicode and limit assertions.');
