import assert from 'node:assert/strict';
import {runEverydayTool} from '../lib/everyday-tools.ts';
import {textStructureB22Guides} from '../lib/text-structure-b22-guides.ts';
for(const g of textStructureB22Guides)assert.equal(await runEverydayTool(g.tool,g.input),g.expected,g.slug);
await assert.rejects(runEverydayTool('extract-email-quoted-lines','No quoted content'),/nonblank quoted lines/);
await assert.rejects(runEverydayTool('markdown-front-matter-split','---\ntitle: Draft'),/Close the front matter/);
await assert.rejects(runEverydayTool('ordered-text-step-audit','A\n===STEPS===\n\nA'),/150 nonblank/);
await assert.rejects(runEverydayTool('ordered-text-step-audit','A\n'.repeat(5001)),/5,000/);
console.log('Six exact batch 22 text guide examples and four boundaries passed.');
