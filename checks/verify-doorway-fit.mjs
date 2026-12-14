import assert from 'node:assert/strict';
import {blankDoorway,doorwaySample,fitMeasure,formatFitChecklist,planDoorwayFit,modelNote} from '../lib/doorway-fit-planner.ts';
import {doorwayFitGuides} from '../lib/doorway-fit-planner-guides.ts';

const shared=planDoorwayFit(doorwaySample('shared'));
assert.equal(shared.top.state,'clear');
assert.deepEqual([shared.top.projectedWidth,shared.top.projectedHeight,shared.top.projectedLength],[6400,8200,14000]);
assert.equal(shared.top.margin,300);
assert.equal(shared.top.limiting.label,'Storage doorway');
assert.match(formatFitChecklist(shared),/Smallest clearance after reserve: 3 cm at Storage doorway\./);
assert.match(formatFitChecklist(shared),/Does not model pivots/);
const different=planDoorwayFit(doorwaySample('different'));
assert.ok(different.allIndividuallyPossible);
assert.deepEqual(different.each.map(x=>x.possible),[1,1]);
assert.equal(different.top.state,'blocked');
assert.match(formatFitChecklist(different),/no single orientation clears all of them/);
const d={length:'200',width:'40.02',height:'30.01',unit:'in',openings:[{label:'Precision test',width:'40.22',height:'30.21',reserve:'0.1'}]};
const exact=planDoorwayFit(d);
assert.equal(exact.top.state,'exact');
assert.equal(exact.top.margin,0);
assert.equal(planDoorwayFit({...d,openings:[{...d.openings[0],height:'30.22',width:'40.23'}]}).top.margin,1);
assert.equal(fitMeasure(1),'0.01');
assert.equal(planDoorwayFit({...d,unit:'cm',length:'10',width:'10',height:'10'}).options.length,1);
assert.throws(()=>planDoorwayFit(blankDoorway()),/Item length/);
assert.throws(()=>planDoorwayFit({...d,length:'1e2'}),/decimal/);
assert.throws(()=>planDoorwayFit({...d,length:'1234'}),/1,000/);
assert.throws(()=>planDoorwayFit({...d,openings:[{...d.openings[0],reserve:'31'}]}),/leaves no usable opening/);
assert.throws(()=>planDoorwayFit({...d,openings:Array(9).fill(d.openings[0])}),/one and eight/);
for(let i=0;i<100;i++){
 const shape=[23+i%9,18+i%29,14+i%18];
 const raw=[[21+i%21,15+i%20],[23+i%25,19+i%18],[17+i%17,25+i%29]];
 const openings=raw.map(([width,height],n)=>({width:String(width),height:String(height),reserve:String(n%2),label:'D'+n}));
 const plan=planDoorwayFit({length:String(shape[0]),width:String(shape[1]),height:String(shape[2]),unit:'cm',openings});
 const via=Math.max(...shape.flatMap((across,a)=>shape.flatMap((up,b)=>a===b?[]:[Math.min(...raw.map(([w,h],n)=>Math.min(w-2*(n%2)-across,h-2*(n%2)-up)))])));
 assert.equal(plan.top.margin,via*100);
}
assert.equal(doorwayFitGuides.length,2);
assert.match(modelNote,/straight path/);
console.log('Doorway Fit Planner: both guide cases, precision, bounds, deduped rotations, and 100 independent orientation checks passed.');
