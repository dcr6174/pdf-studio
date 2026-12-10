import assert from 'node:assert/strict';
import {parseReconcileCsv,reconcileCsv,readReconcileCsv} from '../lib/csv-key-reconcile.ts';
import {csvKeyGuides} from '../lib/csv-key-reconcile-info.ts';
const checked=[
 {expectedRows:4,observedRows:4,matchedRows:2,shortRows:2,extraRows:2,differences:[
  {key:'001',expected:2,observed:1,delta:-1},{key:'002',expected:1,observed:2,delta:1},{key:'005',expected:1,observed:0,delta:-1},{key:'004',expected:0,observed:1,delta:1}
 ]},
 {expectedRows:3,observedRows:2,matchedRows:2,shortRows:1,extraRows:0,differences:[{key:'TS-09',expected:1,observed:0,delta:-1}]},
];
for(const [i,g] of csvKeyGuides.entries()){
 const a=parseReconcileCsv(g.reference),b=parseReconcileCsv(g.observed);
 assert.deepEqual(reconcileCsv(a,a.headers.indexOf(g.referenceKey),b,b.headers.indexOf(g.observedKey)),checked[i]);
}
const a=parseReconcileCsv('\ufeff"id",memo\r\n"యూనిట్","two\nlines"\r\n" quoted ","a ""quote"""\r\n');
assert.deepEqual(a.rows,[['యూనిట్','two\nlines'],[' quoted ','a "quote"']]);
const b=parseReconcileCsv('id\ny\nquoted\n');
assert.equal(reconcileCsv(a,0,b,0).matchedRows,0);
const same=reconcileCsv(a,0,a,0);
assert.equal(same.matchedRows,2);
assert.equal(reconcileCsv(parseReconcileCsv('id\n'),0,b,0).extraRows,2);
assert.throws(()=>reconcileCsv(parseReconcileCsv('id,memo\n"",missing\n'),0,b,0),/nonblank key/);
assert.throws(()=>reconcileCsv(a,-1,b,0),/key column/);
assert.throws(()=>parseReconcileCsv('id,id\n01,02'),/unique/);
assert.throws(()=>parseReconcileCsv('id,note\n01'),/same columns/);
assert.throws(()=>parseReconcileCsv('id\n"one"x'),/quoting/);
assert.throws(()=>parseReconcileCsv('id\n"one'),/quote was not closed/);
assert.throws(()=>parseReconcileCsv('id\n'+'a\n'.repeat(10001)),/10,000/);
await assert.rejects(()=>readReconcileCsv(new File([new Uint8Array([0xff,0xfe])],'bad.csv')),/UTF-8/);
console.log('CSV reconciliation: independently checked guides, exact keys, Unicode, quoted rows, counts and malformed limits PASS.');
