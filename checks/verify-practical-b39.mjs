import assert from 'node:assert/strict';
import {roundRobin,stockCuts,raterAgreement} from '../lib/practical-b39.ts';
import {practicalB39Samples as samples} from '../lib/practical-b39-samples.ts';
import {practicalB39Guides as guides} from '../lib/practical-b39-guides.ts';
const [four,five]=samples['round-robin-round-planner'].map(s=>roundRobin(s.source));
assert.deepEqual(four.rounds[0],{round:1,matches:[['Aster','Dahlia'],['Birch','Cedar']],bye:null});
assert.equal(four.rounds.length,3);assert.equal(four.matches,6);
assert.deepEqual(five.rounds.map(r=>r.bye),['Coral','Pearl','Jade','Ruby','Onyx']);
assert.equal(five.matches,10);
for(let size=2;size<=24;size++){
 const plan=roundRobin(Array.from({length:size},(_,i)=>String(i)).join('\n')),pairs=new Set(),byes=new Set();
 for(const {matches,bye} of plan.rounds){
  assert.equal(new Set(matches.flat()).size,size-(size%2));
  if(bye!==null){assert.equal(matches.flat().includes(bye),false);byes.add(bye);}
  for(const pair of matches){const key=[...pair].sort().join(':');assert.equal(pairs.has(key),false);pairs.add(key);}
 }
 assert.equal(pairs.size,size*(size-1)/2);assert.equal(byes.size,size%2?size:0);
}
assert.throws(()=>roundRobin('É\ne\u0301'),/unique/);
assert.throws(()=>roundRobin('A'),/two/);
const [cabinet,dowels]=samples['linear-stock-cut-planner'].map(s=>stockCuts(s.source,s.stock,s.cut));
assert.deepEqual(cabinet.boards.map(b=>[b.pieces.map(p=>p.length),b.remaining]),[[[60000,39500],100],[[60000,39500],100]]);
assert.equal(cabinet.totalAllowance,800);assert.equal(cabinet.totalRemaining,200);
assert.equal(dowels.boards.length,2);assert.equal(dowels.totalRemaining,0);assert.equal(stockCuts('249.5 x 4','500','0.51').boards.length,4);
assert.throws(()=>stockCuts('300 x 0','500','0'),/pieces/);
assert.throws(()=>stockCuts('500','500','0.01'),/fit/);
assert.throws(()=>stockCuts('1 x 201','500','0'),/pieces/);
for(let i=1;i<=40;i++){
 const plan=stockCuts(Array.from({length:i},(_,k)=>String(1+9*k%83)).join('\n'),'89','0.75');
 assert.equal(plan.boards.flatMap(b=>b.pieces).length,i);
 assert.equal(new Set(plan.boards.flatMap(b=>b.pieces).map(p=>p.id)).size,i);
 for(const b of plan.boards)assert.equal(b.pieces.reduce((sum,p)=>sum+p.length+75,0)+b.remaining,8900);
}
const [archive,constant]=samples['two-rater-agreement-report'].map(s=>raterAgreement(s.source));
assert.equal(archive.kappa,0.25);assert.equal(archive.observed,0.5);assert.equal(archive.expected,1/3);
assert.deepEqual(archive.totals.map(t=>[t.left,t.right,t.matched]),[[2,2,1],[2,2,1],[2,2,1]]);
assert.equal(constant.observed,1);assert.equal(constant.kappa,null);
assert.equal(raterAgreement('A | B\nB | A').kappa,-1);
assert.equal(raterAgreement('A | A\nB | B').kappa,1);
assert.throws(()=>raterAgreement('A | A\nB | B|C'),/vertical bar/);
assert.equal(guides.length,6);
for(const tool of Object.keys(samples))assert.equal(guides.filter(g=>g.tool===tool).length,2);
console.log('B39 practical: 6 guide fixtures and bounds, all pair/bye counts from 2–24, exact cut accounting, kappa extremes passed');
