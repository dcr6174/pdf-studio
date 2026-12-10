import assert from 'node:assert/strict';
import {designCalendarGuides} from '../lib/design-calendar-guides.ts';
import {getEverydayTool, runEverydayTool} from '../lib/everyday-tools.ts';

assert.equal(designCalendarGuides.length,48);
assert.equal(new Set(designCalendarGuides.map(g=>g.slug)).size,48);
const byTool=new Map();
for(const guide of designCalendarGuides){
 assert.ok(getEverydayTool(guide.tool),guide.slug);
 assert.equal(await runEverydayTool(guide.tool,guide.input),guide.expected,guide.slug);
 const inputs=byTool.get(guide.tool)??new Set();
 inputs.add(guide.input);
 byTool.set(guide.tool,inputs);
}
assert.equal(byTool.size,24);
for(const [tool,inputs] of byTool)assert.equal(inputs.size,2,tool);
console.log('PASS: 48 distinct worked examples for 24 design and calendar routes.');
