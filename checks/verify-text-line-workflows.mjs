import assert from 'node:assert/strict';
import {runEverydayTool,extractLineRange,reviewMarkdownTasks,renumberOrderedBlocks} from '../lib/everyday-tools.ts';
import {textLineWorkflowGuides} from '../lib/text-line-workflow-guides.ts';
for(const guide of textLineWorkflowGuides){
 const actual=await runEverydayTool(guide.tool,guide.input);
 assert.equal(actual,guide.expected,guide.slug);
}
assert.equal(extractLineRange('1-1\r\n　清\r\nend'),'　清');
assert.throws(()=>extractLineRange('2-1\na\nb'),/within/);
assert.throws(()=>extractLineRange('1-2\na'),/within/);
assert.throws(()=>extractLineRange('1-2\n'+('x\n'.repeat(5001))),/5,000/);
assert.throws(()=>reviewMarkdownTasks('~~~\n- [x] hidden\n'),/No supported/);
assert.equal(renumberOrderedBlocks('9. A\n2) B\n8) C\n'),'1. A\n1) B\n2) C\n');
console.log('Six exact guides and malformed, fenced and bounded input tests passed.');
