import assert from 'node:assert/strict';
import {PDFDocument} from 'pdf-lib';
import {knockoutBracket,staggeredLayout,serviceTimeline} from '../lib/practical-b42.ts';
import {practicalB42Samples as samples} from '../lib/practical-b42-samples.ts';
import {practicalB42Guides as guides} from '../lib/practical-b42-guides.ts';
assert.equal(guides.length,6);
assert.equal(new Set(guides.map(g=>g.slug)).size,6);
for(const [n,s] of samples['printable-knockout-bracket'].entries()){
 const r=await knockoutBracket(s.source,s.paper),pdf=await PDFDocument.load(r.bytes),page=pdf.getPage(0);
 assert.equal(pdf.getPageCount(),1);assert.equal(r.entrants,n?8:4);assert.equal(r.matches,n?7:3);
 assert.ok(Math.abs(page.getWidth()-(n?792:297*72/25.4))<1e-8);
 assert.ok(Math.abs(page.getHeight()-(n?612:210*72/25.4))<1e-8);
}
const tile=s=>staggeredLayout(s.span,s.tile,s.joint,s.rows,s.pattern);
const [first,second]=samples['staggered-tile-dry-layout'].map(tile);
assert.deepEqual(first,[
 {offset:0,segments:[300,300,30],full:2,startGap:0,endGap:0},
 {offset:155,segments:[145,300,185],full:1,startGap:0,endGap:0},
]);
assert.deepEqual(second.map(r=>r.offset),[0,41,82]);
assert.deepEqual(second[2].segments,[38,120,120,120,5]);
assert.deepEqual(staggeredLayout('30.05','10','5','2','Third module')[1].segments,[5,10,5.05]);
const [one,two]=samples['fifo-service-desk-timeline'].map(s=>serviceTimeline(s.source,s.desks));
assert.deepEqual(one.jobs.map(j=>j.start),[0,5,9]);assert.deepEqual([one.waited,one.maxWait,one.finish],[2,4,11]);
assert.deepEqual(two.jobs.map(j=>[j.name,j.desk,j.start,j.wait]),[['అను',1,0,0],['Nora',2,0,0],['Ira',2,4,3],['Mei',1,7,0]]);
assert.equal(two.finish,8);
await assert.rejects(()=>knockoutBracket('A\nB\nC','A4'),/exactly/);
await assert.rejects(()=>knockoutBracket('A\na\nC\nD','A4'),/distinct/);
await assert.rejects(()=>knockoutBracket('తెలుగు\nB\nC\nD','A4'),/Latin/);
assert.throws(()=>staggeredLayout('99999','1','0','24','Third module'),/1,200/);
assert.throws(()=>staggeredLayout('1','1','1','1','Half module'),/joint/);
assert.throws(()=>serviceTimeline('A | 3 | 2\nB | 1 | 2','2'),/sorted/);
assert.throws(()=>serviceTimeline('A | 0 | 0','1'),/service times/);
console.log('B42 practical: six vector/text examples, geometry, boundaries, and sorted FIFO model passed');
