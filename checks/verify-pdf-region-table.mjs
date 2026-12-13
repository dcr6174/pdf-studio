import assert from 'node:assert/strict';
import {buildRegionTable} from '../lib/pdf-region-table.ts';
const c=(x,y,text,end=x+0.04)=>({x0:x,x1:end,y,text});
const h=[c(.15,.20,'Code'),c(.52,.20,'Qty')];
const a=[{page:2,items:[...h,c(.15,.26,'008'),c(.52,.26,'3'),c(.05,.83,'Page footer')]},
 {page:1,items:[c(.12,.05,'Report title'),...h,c(.15,.26,'007'),c(.52,.26,'=1+1')]},
 {page:4,items:[c(.1,.07,'Scanned exhibit')]}];
const region={left:.1,right:.86,top:.13,bottom:.75,cuts:[.45],rowTolerance:.003};
const result=buildRegionTable(a,region,true);
assert.deepEqual(result,{
 rows:[{page:1,cells:['Code','Qty'],review:false},{page:1,cells:['007','=1+1'],review:false},{page:2,cells:['008','3'],review:false}],
 removedHeaders:1,emptyPages:[4],unplaced:0,
});
const ambiguous=buildRegionTable([{page:6,items:[c(.13,.21,'Side label'),c(.37,.23,'Long label',.58),c(.68,.232,'Other')]}],region);
assert.deepEqual(ambiguous.rows,[{page:6,cells:['Side label',''],review:false},{page:6,cells:['','Long label Other'],review:true}]);
assert.throws(()=>buildRegionTable(a,{...region,cuts:[.6,.25]}),/dividers/);
assert.throws(()=>buildRegionTable(a,{...region,rowTolerance:0}),/tolerance/);
assert.throws(()=>buildRegionTable([a[0],a[0]],region),/different page/);
console.log('Synthetic engine gates passed: selected regions/pages, header rules, page provenance, left-padding zeros, formula-like literals, cross-divider warnings and invalid configuration. No PDF adapter or spreadsheet output tested yet.');
