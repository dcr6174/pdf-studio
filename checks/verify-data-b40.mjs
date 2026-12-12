import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {csvCoverageGaps,csvInterpolateBlank,jsonScalarCounts,readDataB40} from '../lib/data-b40.ts';
import {parseReconcileCsv} from '../lib/csv-key-reconcile.ts';
const fixture=name=>readFile(new URL('../public/samples/data-b40/'+name,import.meta.url),'utf8');
const gaps=csvCoverageGaps(await fixture('stations.csv'),'station','start','end','0','60');
assert.deepEqual(gaps,{window:{start:0,end:60},totalGaps:2,coverage:[{resource:'North',gaps:[{start:30,end:45,length:15}],uncovered:15},{resource:'South',gaps:[{start:0,end:35,length:35}],uncovered:35}]});
assert.deepEqual(csvCoverageGaps(await fixture('shelf-bays.csv'),'aisle','from','to','10','20').coverage,[
 {resource:'తెలుగు',gaps:[{start:16,end:20,length:4}],uncovered:4},{resource:'East',gaps:[{start:10,end:20,length:10}],uncovered:10}
]);
assert.equal(csvCoverageGaps('station,start,end\nX,0,7\nX,8,10\nX,5,8\n','station','start','end','0','10').totalGaps,0);
assert.throws(()=>csvCoverageGaps('station,start,end\nX,2,2\n','station','start','end','0','10'),/increasing endpoints/);
assert.throws(()=>csvCoverageGaps('station,start,end\nX,0,2\n','station','start','end','10','9'),/greater/);
assert.throws(()=>csvCoverageGaps('station,start,end\nX,0,2\n','station','start','start','0','10'),/distinct exact/);
const a=csvInterpolateBlank(await fixture('sensor.csv'),'reading');
assert.deepEqual(parseReconcileCsv(a.text).rows.map(x=>x[1]),['','-1','1','3','5','']);
assert.deepEqual([a.filled,a.unfilled,a.guarded],[2,2,0]);
const b=csvInterpolateBlank(await fixture('survey.csv'),'height');
assert.deepEqual(parseReconcileCsv(b.text).rows,[['001','0','base'],['002','0.000001',"'=CHECK()"],['003','0.000001','తోట']]);
assert.equal(csvInterpolateBlank('name,v\na,0\nb,\nc,-0.000001\n','v').text.split('\r\n')[2],'b,-0.000001');
assert.equal(csvInterpolateBlank('name,v\na,999999999999.000001\nb,\nc,999999999999.000003\n','v').text.split('\r\n')[2],'b,999999999999.000002');
assert.throws(()=>csvInterpolateBlank('name,v\na,1\nb,=1+1\nc,3\n','v'),/plain decimal/);
assert.throws(()=>csvInterpolateBlank('name,v\na,1\nb, \nc,3\n','v'),/plain decimal/);
assert.throws(()=>csvInterpolateBlank('name,v\na,1\n','v'),/two known/);
assert.throws(()=>csvInterpolateBlank("name,v,=bad,'=bad\na,1,v,v\nb,2,v,v\n",'v'),/headers would repeat/);
assert.throws(()=>csvInterpolateBlank('name,v\n'+'.'.repeat(262144),'v'),/256 KiB/);
assert.deepEqual(jsonScalarCounts(await fixture('shipping.json'),'status'),{field:'status',records:6,missing:1,values:[
 {type:'string',value:'ready',count:2},{type:'null',value:null,count:1},{type:'boolean',value:false,count:1},{type:'string',value:'false',count:1}
]});
assert.deepEqual(jsonScalarCounts(await fixture('reading-codes.json'),'code').values,[
 {type:'number',value:'9007199254740993',count:2},{type:'number',value:'9007199254740992',count:1},{type:'string',value:'9007199254740993',count:1},{type:'number',value:'1e0',count:1},{type:'number',value:'1',count:1}
]);
assert.equal(jsonScalarCounts('[{"q":"🪴"},{"q":"\\ud83e\\udeb4"}]','q').values[0].count,2);
assert.equal(jsonScalarCounts('[{"different":"hidden"}]','q').values.length,0);
assert.throws(()=>jsonScalarCounts('[{"q":[]}]','q'),/scalar/);
assert.throws(()=>jsonScalarCounts('[0]','q'),/object/);
assert.throws(()=>jsonScalarCounts('[{"q":null,"q":1}]','q'),/repeat|Duplicate/i);
assert.throws(()=>jsonScalarCounts(JSON.stringify(Array.from({length:301},(_,i)=>({q:i}))),'q'),/300 distinct/);
await assert.rejects(()=>readDataB40(new File([Uint8Array.of(0xff)],'bad.csv')),/UTF-8/);
console.log('PASS B40 data: all six exact guides; typed counts, precise interpolation, coverage gaps, invalid/bounded inputs');
