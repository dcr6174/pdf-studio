import assert from 'node:assert/strict';
import {freezerLabelGuides} from '../lib/freezer-label-guides.ts';
import {blankFreezerLabel,freezerLabelsSample,LABEL_PAPERS,LABEL_HEIGHT,LABEL_WIDTH,LABELS_PER_SHEET,MAX_LABELS,labelDate,labelPosition,prepareFreezerLabels} from '../lib/freezer-labels.ts';

const setup={...blankFreezerLabel(),name:'Black bean chili',packed:'2026-12-01',note:'Mild'};
const first=prepareFreezerLabels(freezerLabelsSample);
assert.equal(first.labels.length,6);
assert.deepEqual(first.labels.map(x=>x.name),['Tomato soup','Tomato soup','Tomato soup','Tomato soup','Lemon rice','Lemon rice']);
assert.equal(first.labels[0].useFirst,'');
assert.equal(first.labels[5].useFirst,'20 Nov 2026');
assert.equal(first.sheets,1);
assert.deepEqual(first.errors,{});
const second=prepareFreezerLabels([{...setup,copies:'13'}]);
assert.equal(second.sheets,2);
assert.equal(second.labels.length,13);
assert.equal(second.labels[12].packed,'1 Dec 2026');
assert.equal(second.labels[12].note,'Mild');
assert.equal(freezerLabelGuides.length,2);
assert.equal(new Set(freezerLabelGuides.map(g=>g.slug)).size,2);
assert.deepEqual(prepareFreezerLabels([blankFreezerLabel()]),{labels:[],errors:{},overflow:false,sheets:0});
assert.equal(labelDate('2000-02-29'),'29 Feb 2000');
for(const d of ['1900-02-29','2026-11-31','2026-02-29','2026-00-01','2026-1-2','1899-12-31','2026-12-01\n'])assert.throws(()=>labelDate(d));
for(const change of [{name:''},{packed:'2026-13-01'},{useFirst:'2026-11-30'},{note:'line\nbreak'},{copies:'0'},{copies:'25'},{copies:'1e1'},{name:'A'.repeat(49)}]){
 const result=prepareFreezerLabels([{...setup,...change}]);
 assert.equal(result.labels.length,0);
 assert.ok(result.errors[0]);
}
assert.equal(prepareFreezerLabels([{...setup,name:'నిమ్మకాయ అన్నం'}]).labels[0].name,'నిమ్మకాయ అన్నం');
const bound=prepareFreezerLabels(Array(4).fill({...setup,copies:'24'}));
assert.equal(bound.labels.length,MAX_LABELS);
assert.equal(bound.sheets,8);
assert.equal(bound.overflow,false);
assert.equal(prepareFreezerLabels([...Array(4).fill({...setup,copies:'24'}),setup]).overflow,true);
for(const key of Object.keys(LABEL_PAPERS)){
 const p=LABEL_PAPERS[key];
 const first=labelPosition(key,0),last=labelPosition(key,LABELS_PER_SHEET-1);
 assert.ok(first.x>20&&first.y>20);
 assert.ok(last.x+LABEL_WIDTH<=p.width-20&&last.y+LABEL_HEIGHT<=p.height-20);
 assert.ok(labelPosition(key,1).x-first.x>LABEL_WIDTH);
 assert.ok(labelPosition(key,2).y-first.y>LABEL_HEIGHT);
 assert.ok(Math.abs(LABEL_WIDTH/72*25.4-88)<1e-7);
 assert.ok(Math.abs(LABEL_HEIGHT/72*25.4-34)<1e-7);
}
console.log('Freezer labels: examples, local date checks, Unicode, page dimensions, and bounds passed.');
