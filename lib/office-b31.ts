import {parseReconcileCsv} from './csv-key-reconcile.ts';

export async function csvToWordTable(file:File){
 if(!file.size||file.size>256*1024)throw Error('Choose non-empty UTF-8 CSV up to 256 KiB.');
 let source:string;
 try{source=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());}
 catch{throw Error('Save the CSV as UTF-8 before importing it.');}
 if([...source].some(ch=>{const n=ch.codePointAt(0)!;return n<32&&![9,10,13].includes(n)||n===0xfffe||n===0xffff;}))
  throw Error('The CSV includes a control character Word XML cannot store.');
 const {headers,rows}=parseReconcileCsv(source);
 if(headers.length>12||rows.length>600||(rows.length+1)*headers.length>3500||[headers,...rows].some(row=>row.some(value=>value.length>4000)))
  throw Error('Use up to 12 columns, 600 rows, 3,500 cells total and 4,000 characters per cell.');
 const {Document,Packer,Paragraph,Table,TableRow,TableCell,TextRun,Tab,WidthType}=await import('docx');
 const table=new Table({width:{size:100,type:WidthType.PERCENTAGE},rows:[headers,...rows].map((row,i)=>new TableRow({
  tableHeader:i===0,
  children:row.map(value=>new TableCell({children:value.split(/\r\n|\r|\n/).map(line=>new Paragraph({
   children:line.split('\t').flatMap((part,j)=>j===0?[new TextRun({text:part,bold:i===0})]:[new TextRun({children:[new Tab()]}),new TextRun({text:part,bold:i===0})])
  }))}))
 }))});
 const doc=new Document({title:'CSV table',creator:'PDF Studio',sections:[{children:[table]}]});
 return {bytes:await Packer.toArrayBuffer(doc),summary:`Created an editable Word table with ${rows.length} data rows and ${headers.length} columns. Values are literal text; quoted line breaks stay inside their cells.`};
}
