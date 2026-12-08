import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {PDFDocument, StandardFonts, degrees} from 'pdf-lib';
import {build} from 'vite';

const dir=mkdtempSync(resolve('.rotation-article-check-'));
const dest='public/examples/guide-intent';
const refresh=process.argv.includes('--refresh');
const examples=[
 {id:'rotate-saved-copy', labels:['Cover','Receipt'], before:[270,270], turns:[90,90], after:[0,0]},
 {id:'rotate-selected-page', labels:['Cover','Receipt','Total'], before:[0,270,0], turns:[0,90,0], after:[0,0,0]},
];
const options={range:'',text:'',title:'',author:'',subject:'',password:'',quality:'compact',angle:'0',margin:'20',start:'1',columns:'2',fields:{}};
const checkRotation=async(bytes,angles)=>assert.deepEqual((await PDFDocument.load(bytes)).getPages().map(p=>p.getRotation().angle),angles);
try{
 await build({configFile:false,logLevel:'error',resolve:{alias:{'@':resolve('.')}},build:{ssr:'lib/pdf-engine.ts',outDir:dir,emptyOutDir:false,rollupOptions:{output:{entryFileNames:'engine.mjs'}}}});
 const {processPDF}=await import(pathToFileURL(join(dir,'engine.mjs')).href);
 for(const e of examples){
  const inputPath=join(dest,e.id+'-input.pdf'),outputPath=join(dest,e.id+'-result.pdf');
  if(refresh){
   const doc=await PDFDocument.create(),font=await doc.embedFont(StandardFonts.Helvetica);
   for(const [i,label] of e.labels.entries()){
    const page=doc.addPage([420,595]);
    page.drawText(label,{font,size:28,x:35,y:535});
    page.drawText('Synthetic example - page '+(i+1),{font,size:12,x:35,y:460});
    page.setRotation(degrees(e.before[i]));
   }
   writeFileSync(inputPath,await doc.save());
  }
  const bytes=new Uint8Array(readFileSync(inputPath));
  await checkRotation(bytes,e.before);
  const file={id:e.id,name:e.id+'.pdf',bytes,size:bytes.length,pages:e.labels.length};
  // Identical to the Rotate workspace: thumbnail turns are page edits; export uses angle zero.
  const pages=e.turns.map((rotation,index)=>({id:e.id+'-'+index,fileId:e.id,index,rotation}));
  const output=await processPDF('rotate',[file],pages,[],options,()=>{});
  const actual=new Uint8Array(await output.blob.arrayBuffer());
  if(refresh)writeFileSync(outputPath,actual);
  for(const [kind,pdf] of [['fresh',actual],['published sample',readFileSync(outputPath)]]){
   await checkRotation(pdf,e.after);
   const path=join(dir,e.id+'.pdf');
   writeFileSync(path,pdf);
   const labels=execFileSync('pdftotext',['-layout',path,'-'],{encoding:'utf8'}).split('\f').map(p=>p.trim().split('\n')[0]).filter(Boolean);
   assert.deepEqual(labels,e.labels,kind+' text and page order for '+e.id);
  }
 }
 console.log('PASS: two rotation scenarios; expected /Rotate values, selectable labels and page order on fresh and checked-in outputs.');
}finally{rmSync(dir,{recursive:true,force:true});}
