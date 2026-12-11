import assert from 'node:assert/strict';
import {runEverydayTool} from '../lib/everyday-tools.ts';
import {textStructureB17Guides} from '../lib/text-structure-b17-guides.ts';
for(const g of textStructureB17Guides)assert.equal(await runEverydayTool(g.tool,g.input),g.expected,g.slug);
await assert.rejects(runEverydayTool('markdown-section-extract','9\n# First'),/Choose a number/);
await assert.rejects(runEverydayTool('markdown-quote-depth-audit','x\n'.repeat(5001)),/5,000/);
assert.deepEqual(JSON.parse(await runEverydayTool('trailing-whitespace-audit','తెలుగు\n🌍')), {lines:2,spans:[]});
console.log('Six exact batch 17 text structure guide cases passed.');
