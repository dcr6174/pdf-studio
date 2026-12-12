import assert from 'node:assert/strict';
import {bingoResult,cssRoleTokens,nextWord,seatPlan,practicalB43Slugs} from '../lib/practical-b43.ts';
import {practicalB43Samples as samples} from '../lib/practical-b43-samples.ts';
import {practicalB43Guides as guides} from '../lib/practical-b43-guides.ts';

assert.equal(new Set(guides.map(g=>g.slug)).size,6);
practicalB43Slugs.forEach(s=>assert.equal(guides.filter(g=>g.tool===s).length,2));
const [garden,workshop]=samples['word-bingo-call-and-check'];
const assess=s=>bingoResult(s.source,s.extras);
assert.deepEqual(assess(garden).filter(v=>!v.missing.length).map(v=>v.line),['Diagonal ↘']);
assert.deepEqual(assess(garden).at(-1).missing,['Oak','Bee']);
assert.equal(assess(workshop).some(v=>!v.missing.length),false);
assert.deepEqual(assess(workshop)[0].missing,['Ruler']);
assert.deepEqual(bingoResult(garden.source,'rain\nLily').at(-2).missing,['Rain']);
assert.throws(()=>bingoResult('A|*|C\nD|X|E\nF|G|H',''),/center/);
assert.throws(()=>bingoResult(garden.source,'Rain\nRain'),/duplicate calls/);
assert.equal(bingoResult(Array.from({length:5},(_,i)=>Array.from({length:5},(_,k)=>String(i*5+k)).join('|')).join('\n'),'').length,12);
assert.equal(nextWord('First\nSecond\nThird','Second\nFirst'),'Second\nFirst\nThird');
assert.throws(()=>nextWord('First\nSecond\nThird','Second\nFirst\nThird'),/Every pool/);
assert.throws(()=>nextWord('First\nSecond\nThird','First | Second'),/without/);
assert.throws(()=>nextWord('First\nSecond\nThird','*'),/without/);
assert.throws(()=>nextWord('First\nSecond\nThird',Array.from({length:60},(_,i)=>'Prior '+i).join('\n')),/already contains 60/);
const nearLimit=nextWord('First\nSecond\nThird',Array.from({length:59},(_,i)=>'Prior '+i).join('\n'));
assert.equal(nearLimit.split('\n').length,60);
assert.doesNotThrow(()=>bingoResult(garden.source,nearLimit));

const [library,club]=samples['reserved-seat-plan'].map(s=>seatPlan(s.source,s.extras,s.rows,s.cols));
assert.deepEqual(library.seats.map(v=>v.label),['Nina','Blocked','రవి','Omar','Lee','Open']);
assert.deepEqual(club.seats.map(v=>v.label),['Blocked','Ivy','Ken','Ana','Open','Blocked']);
assert.equal(library.reserved,1);assert.equal(library.open,1);assert.equal(club.assigned,3);
assert.throws(()=>seatPlan('Nina | A2','A2','2','2'),/unavailable/);
assert.throws(()=>seatPlan('Nina\nOmar','A2','1','2'),/more people/);
assert.equal(seatPlan('A | L12','','12','12').seats.at(-1).label,'A');
assert.deepEqual(seatPlan('Open | A2\nBlocked | A4','A1','1','4').seats.map(v=>[v.state,v.label]),[
 ['blocked','Blocked'],['assigned','Open (participant)'],['open','Open'],['assigned','Blocked (participant)'],
]);

const [reader,badge]=samples['css-role-token-kit'].map(t=>cssRoleTokens(t.source,t.extras));
assert.deepEqual(reader.tests.map(t=>t.score),[21,21,21,21]);
assert.deepEqual(badge.tests.map(t=>t.normal),[true,false,true,true]);
assert.equal(badge.tests[1].score.toFixed(2),'2.10');
assert.equal(cssRoleTokens('#ffffff #777777 #000000 #ffffff','#000000 #ffffff #ffffff #000000').tests[0].normal,false);
assert.match(reader.css,/@media \(prefers-color-scheme: dark\)[\s\S]*--kit-background: #000000;/);
assert.throws(()=>cssRoleTokens('#fffffe; #000000 #000000 #ffffff','#000000 #ffffff #ffffff #000000'),/six-digit HEX/);
console.log('Batch 43 practical engines, six fixtures, boundaries and native CSS passed.');
