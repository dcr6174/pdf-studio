import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import vm from 'node:vm';import ts from 'typescript';
const tools={};vm.runInNewContext(ts.transpile(await readFile('lib/tools.ts','utf8'),{module:ts.ModuleKind.CommonJS}),{exports:tools});assert.equal(tools.PDF_TOOL_COUNT,tools.tools.length);assert(tools.PDF_TOOL_COUNT>60);
const helpers={};vm.runInNewContext(ts.transpile(await readFile('lib/tool-expectations.ts','utf8'),{module:ts.ModuleKind.CommonJS}),{exports:helpers,require:()=>tools});const {splitOutputHint,conversionNotice}=helpers;assert(splitOutputHint().includes('one PDF'));assert(!splitOutputHint().includes('ZIP'));assert(splitOutputHint('separate').includes('Each selected page'));assert(splitOutputHint('groups').includes('semicolons'));assert(conversionNotice('word',{wordMode:'appearance'}).includes('not editable'));assert(conversionNotice('word').includes('reflow'));assert(conversionNotice('docx').includes('not preserved'));
const feedback={};vm.runInNewContext(ts.transpile(await readFile('lib/upload-feedback.ts','utf8'),{module:ts.ModuleKind.CommonJS}),{exports:feedback,Error});for(const error of ['Failed to fetch dynamically imported module','Setting up fake worker failed','The document font could not load'])assert(feedback.uploadFeedback(new Error(error)).reload);assert(!feedback.uploadFeedback(new Error('This PDF is encrypted')).reload);
const sizeSummary={};
vm.runInNewContext(ts.transpile(await readFile('lib/page-size-summary.ts','utf8'),{module:ts.ModuleKind.CommonJS}),{exports:sizeSummary});
assert.equal(sizeSummary.pageSizeSummary(3,1),'3 pages, all the same size','identical pages are one size, not one different size');
assert.equal(sizeSummary.pageSizeSummary(3,2),'3 pages, 2 different sizes');
assert.equal(sizeSummary.pageSizeSummary(2,2),'2 pages, 2 different sizes');
assert.equal(sizeSummary.pageSizeSummary(1,1),'1 page');
assert.ok((await readFile('lib/new-tools/convert.ts','utf8')).includes('pageSizeSummary(n,groups.size)'),'the page-size report uses the shared summary line');
const app=await readFile('app/page.tsx','utf8');assert(app.includes('conversionNotice(view,options)'));assert(app.includes('draftContext(workspace.getSnapshot(),view,options)'));assert(app.includes('data-route-pending'));assert(app.includes('will not transfer automatically'));
assert(app.includes("hasPlacedSignature?'Download signed PDF'"),'a placed signature offers a download, not a second "Sign PDF"');
assert(app.includes("view === 'sign' && hasPlacedSignature ? <Download"),'the finishing action carries the download icon');
const directory=await readFile('components/tools-directory.tsx','utf8');assert(directory.includes('PDF_TOOL_COUNT'),'PDF-only directory reports the live PDF count');
const home=await readFile('components/home-explorer.tsx','utf8');assert.match(home,/data-catalog-size=\{homeTools\.length\}/,'homepage reports the deduplicated full catalogue count');assert.match(home,/<b>\{countLabel\(homeTools\.length\)\}<\/b> tools/,'homepage milestone uses the full catalogue length, not a hardcoded claim');
const categoryHelpers={};
vm.runInNewContext(ts.transpile(await readFile('lib/home-categories.ts','utf8'),{module:ts.ModuleKind.CommonJS}),{exports:categoryHelpers,require:()=>({collections:{},homeTools:[]})});
for(const [value,expected] of [[0,'0'],[99,'90+'],[999,'900+'],[1000,'1,000+'],[1999,'1,000+'],[2000,'1,000+'],[2376,'1,000+']]){
 assert.equal(categoryHelpers.countLabel(value),expected,'catalogue milestone label never rounds up at '+value);
}
console.log('PASS: canonical PDF and full homepage catalogue counts, split defaults/modes, conversion notices beside actions, retriable asset failures and contextual recovery/handoff wiring.');
