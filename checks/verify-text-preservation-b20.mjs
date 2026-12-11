import assert from 'node:assert/strict';
import {runEverydayTool} from '../lib/everyday-tools.ts';
import {textPreservationB20Guides} from '../lib/text-preservation-b20-guides.ts';
for(const g of textPreservationB20Guides)assert.equal(await runEverydayTool(g.tool,g.input),g.expected,g.slug);
await assert.rejects(runEverydayTool('normalize-markdown-unordered-markers','?\n- item'),/choose/);
await assert.rejects(runEverydayTool('format-markdown-pipe-table','|A|B|\n|---|---|\n|short|'),/same number/);
const limited=JSON.parse(await runEverydayTool('audit-latin-greek-cyrillic-boundaries','Aβ'.repeat(1002)));
assert.equal(limited.total,2003);assert.equal(limited.omitted,1003);assert.equal(limited.transitions.length,1000);
console.log('Six exact batch 20 text guides and boundary checks passed.');
