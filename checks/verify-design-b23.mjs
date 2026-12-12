import assert from 'node:assert/strict';
import {bentoSample,buildBento,buildCode,buildScale,codeReport,codeSample,exportBento,exportScale,scaleSample} from '../lib/design-b23.ts';
const first=buildBento(bentoSample);
assert.equal(first.tiles.length,4);
assert.match(first.css,/\.tile-1 \{ grid-column: 1 \/ span 2; grid-row: 1 \/ span 2; \}/);
assert.match(first.css,/@media \(max-width: 800px\)[\s\S]*?\.tile-1 \{ grid-column: auto \/ span 2/);
assert.match(first.css,/@media \(max-width: 480px\)[\s\S]*?\.tile-4 \{ grid-column: auto \/ span 1/);
assert.equal(exportBento(JSON.stringify(bentoSample)),first.css);
const layout={...bentoSample,columns:3,tiles:[
 {label:'Overview & notes <sample>',col:1,row:1,wide:3,tall:1,tablet:2,mobile:1},
 {label:'Orders',col:1,row:2,wide:2,tall:1,tablet:2,mobile:1},
 {label:'Status',col:3,row:2,wide:1,tall:1,tablet:1,mobile:1},
]};
const dashboard=buildBento(layout);
assert.match(dashboard.html,/Overview &amp; notes &lt;sample&gt;/);
assert.match(dashboard.css,/\.tile-1 \{ grid-column: 1 \/ span 3; grid-row: 1 \/ span 1; \}/);
assert.throws(()=>buildBento({...layout,tiles:[layout.tiles[0],layout.tiles[0]]}),/overlaps/);
assert.throws(()=>buildBento({...layout,tiles:[]}),/between 1 and 12/);
assert.throws(()=>exportBento('x'.repeat(17000)),/characters/);
assert.throws(()=>exportBento('{}'),/Desktop columns/);
assert.deepEqual(buildScale(scaleSample).steps.map(x=>x.value),['12.8px','16px','20px','25px','31.25px']);
const rem={...scaleSample,base:18,ratio:1.2,lower:0,upper:2,unit:'rem'};
assert.deepEqual(buildScale(rem).steps.map(x=>x.value),['1.125rem','1.35rem','1.62rem']);
assert.match(exportScale(JSON.stringify(rem)),/--type-base: 1.125rem;/);
assert.throws(()=>buildScale({...rem,ratio:1}),/Ratio/);
assert.throws(()=>buildScale({...rem,upper:7}),/Larger steps/);
const parsed=buildCode(codeSample);
assert.deepEqual([parsed.totals.keyword,parsed.totals.number,parsed.totals.comment],[2,3,1]);
assert.equal(parsed.lines[1],'  // double each value');
const json={source:'{\n  "enabled": true,\n  "caption": "Say \\"hello\\"",\n  "retries": 2\n}',language:'json',theme:'light',numbered:false};
assert.deepEqual(JSON.parse(codeReport(JSON.stringify(json))),{lines:5,theme:'light',lineNumbers:false,keywords:1,strings:4,numbers:1,comments:0});
assert.equal(buildCode({...codeSample,language:'plain',source:'<img src="https://example.test/private.png">'}).tokens[0][0].role,'plain');
assert.throws(()=>buildCode({...codeSample,source:''}),/plain code/);
assert.throws(()=>buildCode({...codeSample,source:'\\t'.repeat(150)}),/lines/);
assert.throws(()=>buildCode({...codeSample,source:'safe\n'.repeat(54)}),/lines/);
console.log('Design batch 23: six guide vectors and bounds verified.');
