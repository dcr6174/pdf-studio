import assert from 'node:assert/strict';
import {groupedHeaderTable,weeklyRota,emergencyContactCard} from '../lib/practical-b36.ts';
import {practicalB36Samples as S} from '../lib/practical-b36-samples.ts';
import {practicalB36Guides as G} from '../lib/practical-b36-guides.ts';
for(const group of Object.values(S))assert.equal(group.length,2);
assert.equal(G.length,6);
assert.equal(new Set(G.map(x=>x.slug)).size,6);
const [library,lab]=S.table.map(x=>groupedHeaderTable(x.main,x.detail,x.body));
assert.deepEqual(library.columns.map(c=>[c.name,c.g]),[['Adults',0],['Children',0],['Adults',1],['Children',1]]);
assert.match(library.html,/<td headers="row-0 group-1 col-1-0">8<\/td>/);
assert.match(lab.html,/<th id="group-1" scope="colgroup" colspan="1">Outlet<\/th>/);
assert.match(lab.html,/<td headers="row-1 group-1 col-1-0">&lt;7.0<\/td>/);
assert.throws(()=>groupedHeaderTable('Caption','A|X\nB|Y','Row|1'),/exactly 2/);
assert.throws(()=>groupedHeaderTable('Caption','A|X|X\nB|Y','Row|1|2|3'),/distinct column/);
const [home,volunteer]=S.rota.map(x=>weeklyRota(x.body,x.main,x.detail));
assert.deepEqual(home.entries.map(x=>x.name),['Uma','Uma','Nila','Ravi','Ravi','Nila','Leela']);
assert.equal(home.loads.reduce((a,b)=>a+b.count*b.count,0),13);
assert.equal(volunteer.output,'Mon: Dev\nWed: Asha\nFri: Meera\nSun: Jai\n');
assert.throws(()=>weeklyRota('A | Mon\nB | Tue','Mon,Wed','2'),/No one is available on Wed/);
assert.throws(()=>weeklyRota('A | all\nB | all','Mon,Tue,Wed','1'),/No rota fits/);
assert.throws(()=>weeklyRota('A | Mon\nB | all','Mon,Mon','3'),/distinct comma-separated/);
// Independent exhaustive enumeration on sixteen deterministic restricted availability patterns.
for(let k=0;k<16;k++){
 const names=['a','b','c'],days=['Mon','Tue','Wed','Thu'],masks=[15,k%15+1,(k*7)%15+1];
 const values=names.map((n,i)=>n+' | '+days.filter((_,j)=>masks[i]&(1<<j)).join(',')).join('\n');
 const choices=[];
 for(let j=0;j<81;j++){
  const a=[0,1,2,3].map(i=>Math.floor(j/3**(3-i))%3);
  const c=names.map((_,i)=>a.filter(x=>x===i).length);
  if(c.every(i=>i<=2)&&a.every((n,d)=>masks[n]&(1<<d)))choices.push([c.reduce((a,b)=>a+b*b,0),a]);
 }
 if(!choices.length)assert.throws(()=>weeklyRota(values,days.join(','),'2'),/No rota fits/);
 else{choices.sort((a,b)=>a[0]-b[0]);assert.deepEqual(weeklyRota(values,days.join(','),'2').entries.map(r=>r.name),choices[0][1].map(i=>names[i]));}
}
const [travel,telugu]=S.card.map(x=>emergencyContactCard(x.main,x.body,x.detail,x.lang));
assert.match(travel.html,/width:86mm;[^}]*min-height:54mm/);
assert.match(travel.html,/<dd dir="auto">\+1 202 555 0101<\/dd>/);
assert.match(telugu.html,/<html lang="te">/);
assert.match(telugu.html,/width:105mm;[^}]*min-height:148mm/);
assert.match(telugu.html,/పక్కింటికి సమాచారం ఇవ్వండి/);
assert.throws(()=>emergencyContactCard('Test','A|v\nA|w','wallet','en'),/only once/);
assert.throws(()=>emergencyContactCard('Test','A|v','wallet','" lang="'),/language/);
const escaped=emergencyContactCard('<open>','A|<em>Text</em>','wallet','en').html;
assert.match(escaped,/&lt;em&gt;Text&lt;\/em&gt;/);
assert.doesNotMatch(escaped,/<em>/);
console.log('PASS B36 practical independent grouped HTML, rota optimization and multilingual print HTML.');
