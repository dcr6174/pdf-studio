import assert from 'node:assert/strict';
import {buildSupportReport,DEFAULT_REPORT_SELECTION,layoutRows,normalizeViewport,reportStatus,SUPPORT_SAMPLE,supportReportExample} from '../lib/browser-support-report.ts';
const tail='\n\nChecks describe this tab at test time. They do not identify the device or diagnose the cause of a failure.\n';
assert.equal(supportReportExample('Layout only'),'Browser support report\nDisplay and input\nPage viewport: 360 × 780 CSS px\nBrowser-reported screen: 360 × 800 CSS px\nDevice pixel ratio: 2\nTouch input reported: Yes'+tail);
assert.equal(supportReportExample('Graphics only'),'Browser support report\nGraphics\nCanvas 2D: Worked in this tab\nWebGL context: Unavailable or blocked in this tab'+tail);
assert.throws(()=>supportReportExample('Nothing'),/Layout only/);
assert.throws(()=>buildSupportReport(SUPPORT_SAMPLE,{layout:false,graphics:false,local:false}),/Select at least one/);
assert.equal(reportStatus('not tested'),'Not checked');
assert.deepEqual(normalizeViewport({width:320.22,height:800.5,screenWidth:Infinity,screenHeight:-5,dpr:2.22222,touch:false}),
 {width:320,height:801,screenWidth:0,screenHeight:0,dpr:2.222,touch:false});
assert.equal(layoutRows({...SUPPORT_SAMPLE.viewport,dpr:Infinity})[2][1],'Not reported');
assert.match(buildSupportReport(SUPPORT_SAMPLE,DEFAULT_REPORT_SELECTION),/Background worker: Worked in this tab/);
assert.doesNotMatch(buildSupportReport({...SUPPORT_SAMPLE,userAgent:'SECRET',address:'IP',gpu:'NAME'},DEFAULT_REPORT_SELECTION),/SECRET|\bIP\b|NAME/);
console.log('Browser support report: two worked outputs, subset export, viewport units and no identifier fields passed.');
