import assert from 'node:assert/strict';
import {clozeWorksheet,webFigure,multiLegClock,previewRasterType} from '../lib/practical-b37.ts';
import {practicalB37Samples as s} from '../lib/practical-b37-samples.ts';
import {practicalB37Guides} from '../lib/practical-b37-guides.ts';
assert.equal(new Set(practicalB37Guides.map(g=>g.slug)).size,6);
for (const tool of new Set(practicalB37Guides.map(g=>g.tool))) assert.equal(practicalB37Guides.filter(g=>g.tool===tool).length,2);
for(const [test,expected] of [[s.cloze[0],['wetland','Reeds']],[s.cloze[1],['నీరు','రంగు']]]){
 const r=clozeWorksheet(test.title,test.text);
 assert.deepEqual(r.answers,expected);
 assert.match(r.worksheet,/aria-label="Gap 1">\[1\]/);
 assert.match(r.worksheet,/aria-label="Gap 2">\[2\]/);
 for(const word of expected){assert(!r.worksheet.includes(word));assert(r.key.includes(word));}
}
const escape=clozeWorksheet('A < B','<script>[[a <> b]]!</script>');
assert(escape.worksheet.includes('&lt;script&gt;'));assert(escape.key.includes('a &lt;&gt; b'));
assert(!escape.key.includes('<script'));assert.throws(()=>clozeWorksheet('Title','word [[bad]'),/Mark|close/i);
assert.throws(()=>clozeWorksheet('Title','word [[[bad]]]'),/brackets/i);
assert.throws(()=>clozeWorksheet('Title','[[x]] '.repeat(41)),/40/);
const figure=s.figure[0],decor=s.figure[1];
assert.equal(webFigure(figure.meaning,figure.path,figure.alt,figure.caption).output,'<figure>\n  <img src="images/library-return.png" alt="Book return slot to the left of the main entrance">\n  <figcaption>After-hours returns are accepted here.</figcaption>\n</figure>\n');
assert.equal(webFigure(decor.meaning,decor.path,decor.alt,decor.caption).output,'<figure>\n  <img src="images/trail-divider.webp" alt="">\n</figure>\n');
assert(webFigure('informative','x.png','<quote> " &','<script>').output.includes('alt="&lt;quote&gt; &quot; &amp;"'));
for (const path of ['https://example.org/x.png','//test/x.png','../x.png','x.jpg?ref=secret','x.svg','a" onerror="x.png']) assert.throws(()=>webFigure('informative',path,'Alt',''),/relative path/i);
assert.throws(()=>webFigure('decorative','x.png','Alt',''),/Clear/);
assert.throws(()=>webFigure('informative','x.png','',''),/alternative/);
for(const [sample,expected] of [[s.timeline[0],[2,'02:00',170,20]],[s.timeline[1],[1,'11:20',175,15]]]){
 const r=multiLegClock(sample.start,sample.steps);
 assert.deepEqual([r.last.endDay,r.last.end,r.travel,r.breaks],expected);
}
assert.equal(multiLegClock('00:00','travel | Midnight | 1440').last.endDay,2);
assert.throws(()=>multiLegClock('24:00','travel | x | 10'),/24-hour/);
assert.throws(()=>multiLegClock('23:58','travel | x | -1'),/minutes/);
assert.throws(()=>multiLegClock('08:10','break | x | 10'),/one travel/);
assert.throws(()=>multiLegClock('08:10',Array(8).fill('travel | x | 1440').join('\n')),/seven days/);
const pngHead=Uint8Array.from([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82,0,0,0,2,0,0,0,2,8,6,0,0,0,0,0,0,0,0,0,0,8,73,68,65,84]);
assert.equal(previewRasterType(pngHead),'image/png');
const huge=pngHead.slice();new DataView(huge.buffer).setUint32(16,100000);
assert.throws(()=>previewRasterType(huge),/dimensions/);
const anim=pngHead.slice();anim.set([97,99,84,76],37);
assert.throws(()=>previewRasterType(anim),/Animated/);
const jpgHead=Uint8Array.from([255,216,255,192,0,8,8,0,64,0,128,3]);
assert.equal(previewRasterType(jpgHead),'image/jpeg');assert.throws(()=>previewRasterType(jpgHead.slice(0,5)),/dimensions/);
console.log('PASS B37 six original examples, exact output, escaping, midnight arithmetic, and bounds.');
