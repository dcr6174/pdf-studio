import assert from 'node:assert/strict';
import {calculatePlanning,getPlanningTool} from '../lib/planning-tools.ts';
import {practicalPlanningGuides} from '../lib/practical-planning-guides.ts';
assert.equal(practicalPlanningGuides.length,38);
assert.equal(new Set(practicalPlanningGuides.map(g=>g.slug)).size,38);
const count=new Map();
for(const g of practicalPlanningGuides){
 const tool=getPlanningTool(g.tool);
 assert.ok(tool,g.tool);
 assert.deepEqual(Object.keys(g.inputs).sort(),tool.fields.map(x=>x.id).sort());
 assert.equal(calculatePlanning(g.tool,g.inputs).value,g.expected,g.slug);
 count.set(g.tool,(count.get(g.tool)||0)+1);
}
assert.equal(count.size,19);for(const n of count.values())assert.equal(n,2);
console.log('PASS: 38 independently specified examples across 19 practical calculators.');
