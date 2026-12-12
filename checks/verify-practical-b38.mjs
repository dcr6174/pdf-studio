import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {fractionSheet, matchingSheet, coordinateGraph,paperSize} from '../lib/practical-b38.ts';
import {fractionPdf,matchingPdf,graphPdf} from '../lib/practical-b38-pdf.ts';

const a=fractionSheet('1/2\n2/4\n4/8'),b=fractionSheet('0/6\n5/6\n6/6');
assert.deepEqual(a,[{numerator:1,denominator:2},{numerator:2,denominator:4},{numerator:4,denominator:8}]);
assert.deepEqual(b.map(r=>r.numerator),[0,5,6]);
const weather=matchingSheet('Rain | Water drops\nWind | Moving air\nCloud | Floating droplets','42'),pairs=matchingSheet('Compass | Shows directions\nScale | Compares distances\nLegend | Explains symbols\nGrid | Locates squares','17');
assert.deepEqual(weather,{left:['Rain','Wind','Cloud'],right:['Moving air','Floating droplets','Water drops'],answers:['C','A','B']});
assert.deepEqual(matchingSheet('Rain | Water drops\nWind | Moving air\nCloud | Floating droplets','42'),weather);
assert.notDeepEqual(matchingSheet('Rain | Water drops\nWind | Moving air\nCloud | Floating droplets','3'),weather);
assert.deepEqual(pairs,{left:['Compass','Scale','Legend','Grid'],right:['Compares distances','Locates squares','Explains symbols','Shows directions'],answers:['D','A','C','B']});
const metric=coordinateGraph('A4','5','5'),large=coordinateGraph('Letter','10','2');
assert.deepEqual([metric.halfX,metric.halfY,large.halfX,large.halfY],[17,26,9,12]);
assert.equal(metric.step,5*72/25.4);
for(const invalid of ['','9/8','1/0','3/2','1/25','1.5/2','<svg>','1/2\n'.repeat(9)])assert.throws(()=>fractionSheet(invalid));
for(const [s,c] of [['','2'],['A|B\nC|తెలుగు','1'],['A|B\nA|C','2'],['A  X|B\na x|C','2'],['AA|'+('x'.repeat(29))+'\nCC|DD','2'],['A|B\nC|D','0'],['A|B\nC|D','10000']])assert.throws(()=>matchingSheet(s,c));
assert.throws(()=>paperSize('Executive'));
for(const [p,s,i] of [['A4','3','5'],['A4','13','5'],['Letter','4','1'],['Letter','4.5','2']])assert.throws(()=>coordinateGraph(p,s,i));
assert.equal(fractionSheet('24/24')[0].numerator,24);
const pdfs={
 'fraction-a-student':await fractionPdf(a,'A4',false),'fraction-a-key':await fractionPdf(a,'A4',true),
 'fraction-b-student':await fractionPdf(b,'Letter',false),'fraction-b-key':await fractionPdf(b,'Letter',true),
 'match-a-student':await matchingPdf(weather,'A4',false),'match-a-key':await matchingPdf(weather,'A4',true),
 'match-b-student':await matchingPdf(pairs,'Letter',false),'match-b-key':await matchingPdf(pairs,'Letter',true),
 'graph-a':await graphPdf(metric),'graph-b':await graphPdf(large)
};
for(const x of Object.values(pdfs))assert.equal(new TextDecoder().decode(x.slice(0,8)),'%PDF-1.7');
if(process.argv[2]){
 await mkdir(process.argv[2],{recursive:true});
 for(const [name,bytes] of Object.entries(pdfs))await writeFile(join(process.argv[2],name+'.pdf'),bytes);
}
console.log('B38 practical six scenarios, bounded rejection and ten generated PDFs passed.');
