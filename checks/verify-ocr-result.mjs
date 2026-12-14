import assert from 'node:assert/strict';
import {emptyOcrCoverage,ocrPageList,ocrResultPresentation} from '../lib/ocr-result.ts';
assert.equal(ocrResultPresentation({...emptyOcrCoverage(),added:[1],empty:[2],outside:[4]}).state,'partial');
assert.equal(ocrResultPresentation({...emptyOcrCoverage(),existing:[1]}).state,'existing');
assert.equal(ocrResultPresentation({...emptyOcrCoverage(),existing:[1],empty:[2]}).title,'No new searchable text was added.');
assert.equal(ocrResultPresentation({...emptyOcrCoverage(),empty:[1],outside:[2]}).state,'empty');
assert.equal(ocrResultPresentation({...emptyOcrCoverage(),added:[1],existing:[2]}).state,'ready');
assert.equal(ocrPageList([1,2,3,5,7,8]),'1–3, 5, 7–8');
console.log('OCR coverage result labels and page ranges passed.');
