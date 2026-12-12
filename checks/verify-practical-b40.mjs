import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {PDFDocument} from 'pdf-lib';
import {bakersFormula,clockText,printerCheckSheet,raceCheckpoints} from '../lib/practical-b40.ts';
for(const [paper,direction,width,height] of [['A4','Portrait',210,297],['Letter','Landscape',279.4,215.9]]){
 const result=await printerCheckSheet(paper,direction),pdf=await PDFDocument.load(result.bytes),{width:w,height:h}=pdf.getPage(0).getSize();
 assert.equal(pdf.getPageCount(),1);
 assert.ok(Math.abs(w-width*72/25.4)<0.00001&&Math.abs(h-height*72/25.4)<0.00001);
 if(process.env.PRACTICAL_B40_NATIVE_DIR){const d=process.env.PRACTICAL_B40_NATIVE_DIR;await mkdir(d,{recursive:true});await writeFile(d+'/'+paper+'.pdf',result.bytes);}
}
await assert.rejects(()=>printerCheckSheet('A3','Portrait'),/A4/);
assert.deepEqual(raceCheckpoints('5','1','0:27:30','km').checkpoints.map(c=>clockText(c.seconds)),['00:05:30','00:11:00','00:16:30','00:22:00','00:27:30']);
assert.deepEqual(raceCheckpoints('7.3','2','1:10:00','mi').checkpoints.map(c=>[c.distance,clockText(c.seconds),c.finish]),[[2,'00:19:11',false],[4,'00:38:21',false],[6,'00:57:32',false],[7.3,'01:10:00',true]]);
assert.throws(()=>raceCheckpoints('5','0.001','0:27:30','km'),/100 checkpoints/);
assert.throws(()=>raceCheckpoints('5','1','0:59:60','km'),/hours:minutes:seconds/);
assert.deepEqual(bakersFormula('Flour | 100\nWater | 70\nSalt | 2\nYeast | 1','865').ingredients.map(x=>x.grams),[500,350,10,5]);
assert.deepEqual(bakersFormula('Flour | 100\nWater | 62.5\nSalt | 2.3\nOil | 2','487.1').ingredients.map(x=>x.grams),[292,182.5,6.7,5.9]);
assert.deepEqual(bakersFormula('పిండి | 100\nనీరు | 100','0.1').ingredients.map(x=>x.grams),[0.1,0]);
assert.throws(()=>bakersFormula('Flour | 99.99\nWater | 70','861'),/100%/);
assert.throws(()=>bakersFormula('Flour | 100\nWater | 70\nwater | 20','861'),/unique/);
console.log('PASS practical B40: six guides, native PDF bounds, finish checkpoints and exact total rounding');
