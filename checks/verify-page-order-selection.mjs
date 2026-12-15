import assert from 'node:assert/strict';
import { applyPageOrderSelection } from '../lib/pdf-page-order-selection.ts';
const pages=Object.freeze(['A','B','C','D','E']);
assert.deepEqual(applyPageOrderSelection(pages,[4,1,4],'reverse'), ['A','E','C','D','B']);
assert.deepEqual(applyPageOrderSelection(pages,[4,1,4],'duplicate'), ['A','B','B','C','D','E','E']);
assert.deepEqual(applyPageOrderSelection(pages,[2],'reverse'),pages);
assert.deepEqual(applyPageOrderSelection(pages,[],'duplicate'),pages);
assert.deepEqual(pages,['A','B','C','D','E']);
console.log('PASS: selective reversal and duplication use physical positions without changing original pages.');
