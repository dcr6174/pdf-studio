import assert from 'node:assert/strict';
import {runEverydayTool} from '../lib/everyday-tools.ts';
import {textLayoutB18Guides} from '../lib/text-layout-b18-guides.ts';
for (const guide of textLayoutB18Guides) assert.equal(await runEverydayTool(guide.tool, guide.input), guide.expected, guide.slug);
await assert.rejects(runEverydayTool('limit-blank-line-runs','11\nitem'),/0 to 10/);
await assert.rejects(runEverydayTool('text-line-ending-audit','a\n'.repeat(5001)),/5,000/);
assert.deepEqual(JSON.parse(await runEverydayTool('markdown-setext-candidate-audit','Dense paragraph\ncontinues here\n----')), {candidates:[]});
assert.deepEqual(JSON.parse(await runEverydayTool('markdown-setext-candidate-audit','~~~html\n<!--\n~~~\n\nTitle\n====')), {candidates:[{textLine:5,underlineLine:6,level:1}]});
console.log('Six exact batch 18 text layout cases passed.');
