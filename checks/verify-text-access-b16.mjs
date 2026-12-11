import assert from 'node:assert/strict';
import {runEverydayTool} from '../lib/everyday-tools.ts';
import {textAccessB16Guides} from '../lib/text-access-b16-guides.ts';
for(const g of textAccessB16Guides)assert.equal(await runEverydayTool(g.tool,g.input),g.expected,g.slug);
for(const g of textAccessB16Guides.slice(0,1))await assert.rejects(runEverydayTool(g.tool,'x\n'.repeat(5001)),/5,000/);
console.log('Six exact batch 16 text guide cases passed.');
