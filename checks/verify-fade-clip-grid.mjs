import assert from 'node:assert/strict';
import {cssResponsiveCardGrid} from '../lib/everyday-tools.ts';
import {fadeClipGridGuides} from '../lib/fade-clip-grid-guides.ts';
for(const g of fadeClipGridGuides.filter(g=>g.tool==='css-responsive-card-grid'))assert.equal(cssResponsiveCardGrid(g.input),g.expected);
for(const bad of ['0 12 auto-fit','160 97 auto-fill','160 12 repeat','160 12 auto-fit url(evil)',''])assert.throws(()=>cssResponsiveCardGrid(bad));
console.log('PASS both responsive CSS grid examples and input limits.');
