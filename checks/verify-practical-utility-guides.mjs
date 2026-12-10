import assert from 'node:assert/strict';
import {getEverydayTool,runEverydayTool} from '../lib/everyday-tools.ts';
import {practicalUtilityGuides} from '../lib/practical-utility-guides.ts';
import {designCalendarGuides} from '../lib/design-calendar-guides.ts';

import {privacyNetworkGuides} from '../lib/privacy-network-guides.ts';

const all=[...designCalendarGuides,...practicalUtilityGuides,...privacyNetworkGuides];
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

const privacyInputs=new Map();
assert.equal(privacyNetworkGuides.length,22);
for(const g of privacyNetworkGuides){
 assert.ok(getEverydayTool(g.tool),g.tool);
 const observed=await runEverydayTool(g.tool,g.input);
 if(g.randomBytes){
  assert.match(observed,/^[A-Za-z0-9_-]+$/);
  assert.equal(observed.length,Math.ceil(g.randomBytes*4/3),g.slug);
  assert.equal(Buffer.from(observed,'base64url').length,g.randomBytes,g.slug);
  assert.notEqual(observed,await runEverydayTool(g.tool,g.input),g.slug);
 }else{
  assert.equal(observed,g.expected,g.slug);
 }
 if(!privacyInputs.has(g.tool))privacyInputs.set(g.tool,new Set());
 privacyInputs.get(g.tool).add(g.input);
}
assert.equal(privacyInputs.size,11);
for(const [slug,inputs] of privacyInputs)assert.equal(inputs.size,2,slug);
console.log('PASS: 22 privacy and network examples, including random output shape and exact Unicode.');
