import assert from 'node:assert/strict';
import {runEverydayTool as run} from '../lib/everyday-tools.ts';
import {editorialReviewGuides as guides} from '../lib/editorial-review-guides.ts';
assert.equal(guides.length,6);
assert.equal(new Set(guides.map(g=>g.tool)).size,3);
for(const g of guides)assert.equal(await run(g.tool,g.input),g.expected,g.slug);

assert.equal(await run('straighten-smart-quotes','“తెలుగు”\r\n‘é’ 6′ 2″'),'"తెలుగు"\r\n\'é\' 6′ 2″');
assert.deepEqual(JSON.parse(await run('repeated-phrase-finder','Café menu.\nCafé menu.\nCafé, menu.')).phrases,[{phrase:'café menu',count:2,firstLines:[1,2]}]);
assert.deepEqual(JSON.parse(await run('repeated-phrase-finder','Very very very very')).phrases,[{phrase:'very very',count:3,firstLines:[1,1,1]},{phrase:'very very very',count:2,firstLines:[1,1]}]);
await assert.rejects(()=>run('repeated-phrase-finder','a'.repeat(1601)),/1,600/);
const mk='markdown-reference-link-audit';
assert.deepEqual(JSON.parse(await run(mk,'\x60\x60\x60\n[demo][no]\n\x60\x60\x60\n    [example][nothing]\n[go][right]\n<!-- [skip][ignored] -->\n[right]: <https://example.com/private/path>')).explicitMatches,[{label:'right',referenceLines:[5],firstDefinitionLine:7}]);
assert.doesNotMatch(await run(mk,'[x][a]\n[a]: https://example.com/private/'),/example\.com/);
assert.deepEqual(JSON.parse(await run(mk,'[x][]\n[x]\n![image][x]\n[x]: /a')).explicitMatches,[]);
await assert.rejects(()=>run(mk,Array.from({length:601},(_,i)=>'[x'+i+']: /').join('\n')),/600 distinct/);
console.log('PASS: six editorial guides, exact Unicode behavior, repeated phrase boundaries, Markdown code and comment exclusions and limits.');
