import assert from 'node:assert/strict';
import {PDFDocument} from 'pdf-lib';
import {retailSheetGuides} from '../lib/retail-label-info.ts';
import {exportRetailSheet,makeRetailSheet,MM_TO_PT,retailLabelGeometry,RETAIL_LABEL_WIDTH,RETAIL_LABEL_HEIGHT,SYMBOL_WIDTH} from '../lib/retail-label.ts';
const [mix,repeat]=retailSheetGuides.map(guide=>makeRetailSheet(guide.input,guide.paper));
assert.equal(mix.count,5);
assert.deepEqual(mix.pages[0].map(code=>code.digits),['4006381333931','4006381333931','4006381333931','036000291452','036000291452']);
assert.equal(repeat.count,23);
assert.deepEqual(repeat.pages.map(page=>page.length),[21,2]);
assert.ok(repeat.pages.flat().every(code=>code.digits==='036000291452'));
for(const [sheet,dimensions] of [[mix,[210,297]],[repeat,[215.9,279.4]]]){
 const pdf=await PDFDocument.load(await exportRetailSheet(sheet));
 assert.equal(pdf.getPageCount(),sheet.pages.length);
 assert.ok(pdf.getPages().every(page=>Math.abs(page.getWidth()-dimensions[0]*MM_TO_PT)<.000001&&Math.abs(page.getHeight()-dimensions[1]*MM_TO_PT)<.000001));
 const ending=sheet.geometry.location(20);
 assert.ok(ending.left+RETAIL_LABEL_WIDTH<dimensions[0]-8);
 assert.ok(ending.top+RETAIL_LABEL_HEIGHT<dimensions[1]-8);
 assert.ok(ending.left<ending.symbolLeft&&ending.symbolLeft+SYMBOL_WIDTH<ending.left+RETAIL_LABEL_WIDTH);
}
assert.equal(retailLabelGeometry('letter').location(0).left,(215.9-184)/2);
assert.equal(makeRetailSheet('UPC-A 036000291452','a4').count,1);
assert.throws(()=>makeRetailSheet('EAN13 400638133393 2\n\nUPCA 036000291453','a4'),/Line 3.*should be 2/);
assert.throws(()=>makeRetailSheet('UPCA 036000291452 211','a4'),/210 labels/);
assert.throws(()=>makeRetailSheet('UPCA 036000291452 210\nUPCA 036000291452','letter'),/210 labels/);
assert.throws(()=>makeRetailSheet('EAN-13 400638133393 0','a4'),/optional copies/);
assert.throws(()=>makeRetailSheet('','a4'),/Add at least one/);
console.log('PASS: two guide sample counts, repeated order, row errors, bounds and vector PDF dimensions.');
