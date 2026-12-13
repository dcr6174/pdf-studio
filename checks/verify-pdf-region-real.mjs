import assert from 'node:assert/strict';
import {getDocument} from 'pdfjs-dist/legacy/build/pdf.mjs';
import {makeRegionExample,regionTableExamples} from '../lib/pdf-region-table-examples.ts';
import {readRegionTable} from '../lib/pdf-region-table-client.ts';
for(const slug of Object.keys(regionTableExamples)){
 const file=await makeRegionExample(slug);
 const data=new Uint8Array(await file.arrayBuffer());
 const source={doc:await getDocument({data,isEvalSupported:false}).promise};
 try{
  const {pages,region,removeRepeatedHeader}=regionTableExamples[slug];
  const rows=await readRegionTable(source,pages,region,removeRepeatedHeader,new AbortController().signal);
  if(slug==='repeat-header') {
   assert.equal(rows.removedHeaders,1);
   assert.deepEqual(rows.rows.map(r=>[r.page,...r.cells]),[[1,'Code','Qty'],[1,'007','4'],[2,'008','3']]);
  } else {
   assert.equal(rows.rows[1].review,true);
   assert.deepEqual(rows.rows[2].cells,['Notebook','=1+1']);
  }
 }finally{await source.doc.destroy();}
}
console.log('Two generated selectable PDFs opened in PDF.js: exact extracted pages/strings, crop, repeated header and crossing flags.');
