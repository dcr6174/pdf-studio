import assert from 'node:assert/strict';
import {getEverydayTool,runEverydayTool} from '../lib/everyday-tools.ts';
import {practicalUtilityGuides} from '../lib/practical-utility-guides.ts';
import {designCalendarGuides} from '../lib/design-calendar-guides.ts';

const all=[...designCalendarGuides,...practicalUtilityGuides];
assert.equal(new Set(all.map(g=>g.slug)).size,all.length);
assert.equal(practicalUtilityGuides.length,70);
const tools=new Map();
for(const g of practicalUtilityGuides){
 assert.ok(getEverydayTool(g.tool),g.tool);
 assert.equal(await runEverydayTool(g.tool,g.input),g.expected,g.slug);
 if(!tools.has(g.tool))tools.set(g.tool,new Set());
 tools.get(g.tool).add(g.input);
}
assert.equal(tools.size,35);
for(const [slug,inputs] of tools)assert.equal(inputs.size,2,slug);
console.log('PASS: 70 checked worked examples across 35 routes; all guide slugs unique.');
