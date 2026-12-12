import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {PDFDocument} from 'pdf-lib';
import {foldedNameTents,seededGroups,mountingMarks} from '../lib/practical-b41.ts';
import {practicalB41Samples as samples} from '../lib/practical-b41-samples.ts';
const [a,b]=samples['printable-folded-name-tents'],paths=await mkdtemp(join(tmpdir(),'b41-tents-'));
try{
 for(const [index,s] of [a,b].entries()){
  const out=await foldedNameTents(s.source,s.paper);
  assert.equal(out.count,index===0?3:5);
  const pdf=await PDFDocument.load(out.bytes);
  assert.equal(pdf.getPageCount(),index+1);
  for (const page of pdf.getPages()) assert.ok(Math.abs(page.getWidth()-(index===0?210*72/25.4:612))<1e-6);
  if(process.env.B41_PDF_WITNESS)await writeFile(join(process.env.B41_PDF_WITNESS,s.paper+'.pdf'),out.bytes);
 }
 await assert.rejects(()=>foldedNameTents('Amina\nరవి','A4'),/Latin/);
 await assert.rejects(()=>foldedNameTents(Array(41).fill('A').join('\n'),'A4'),/40 names/);
 await assert.rejects(()=>foldedNameTents('Amina','bad'),/Letter/);
}finally{await rm(paths,{force:true,recursive:true});}
const groupsExpected=[[['Eli','Bela','Farah'],['Gita','Asha'],['Dina','Cato']],[['Mei','Zoe','రవి'],['Omar','అనూ','Eva']]];
samples['seeded-group-divider'].forEach((s,i)=>{
 const r=seededGroups(s.source,s.count,s.seed);
 assert.deepEqual(r.groups,groupsExpected[i]);
 assert.deepEqual(r.groups.flat().sort(),s.source.split('\n').sort());
 assert.ok(Math.max(...r.groups.map(g=>g.length))-Math.min(...r.groups.map(g=>g.length))<=1);
});
assert.throws(()=>seededGroups('A\na','2','0'),/distinct/);
assert.throws(()=>seededGroups('A\nB','2','4294967296'),/whole seed/);
assert.throws(()=>seededGroups('A\nB','3','0'),/at least one/);
const marks=[{nominalGap:200,positions:[70,270,470,670,870]},{nominalGap:26.667,positions:[2.125,28.792,55.458,82.125]}];
samples['even-mounting-mark-planner'].forEach((s,i)=>assert.deepEqual(mountingMarks(s.span,s.left,s.right,s.count),marks[i]));
assert.throws(()=>mountingMarks('100','40','60','5'),/positive span/);
assert.throws(()=>mountingMarks('0.001','0','0','4'),/precision/);
assert.throws(()=>mountingMarks('100000.001','0','0','3'),/100,000/);
assert.throws(()=>mountingMarks('100','','0','3'),/millimetres/);
console.log('B41 practical: six worked vectors and PDF/seed/geometry bounded inputs passed.');
