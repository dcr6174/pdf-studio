'use client';
import {useRef,useState} from 'react';
import {columnLabel,inspectWorkbook} from '@/lib/xlsx-inventory';
import {workbookGuides} from '@/lib/xlsx-inventory-info';
const visibility={visible:'Visible',hidden:'Hidden',veryHidden:'Very hidden'};
type Inventory=Awaited<ReturnType<typeof inspectWorkbook>>;
export function XlsxInventoryWorkspace(){
 const request=useRef(0);
 const [data,setData]=useState<Inventory|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[status,setStatus]=useState('');
 async function run(load:()=>Promise<File>){
  const id=++request.current;
  setError('');setData(null);setBusy(true);setStatus('Inspecting workbook…');
  try{
   const report=await inspectWorkbook(await load());
   if(request.current===id){setData(report);setStatus('Workbook inspected.');}
  }catch(e){if(request.current===id){setError(e instanceof Error?e.message:'Could not inspect this workbook.');setStatus('');}}
  finally{if(request.current===id)setBusy(false);}
 }
 function download(){
  if(!data)return;
  const uri=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)+'\n'],{type:'application/json'}));
  const anchor=document.createElement('a');anchor.href=uri;anchor.download='pdf-studio-xlsx-inventory.json';anchor.click();setTimeout(()=>URL.revokeObjectURL(uri),1000);setStatus('Report download started.');
 }
 return <section className="inventory-panel" aria-labelledby="xlsx-input">
  <h2 id="xlsx-input">Choose a workbook</h2>
  <p id="xlsx-format">Select an .xlsx file up to 24 MiB with at most 80 tabs. Password-protected workbooks and older .xls files are not supported.</p>
  <label htmlFor="xlsx-file">XLSX workbook</label>{' '}
  <input id="xlsx-file" aria-describedby="xlsx-format" type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={e=>{
   const file=e.currentTarget.files?.[0];if(file)void run(async()=>file);e.currentTarget.value='';
  }}/>
  <div className="inventory-actions">
  {workbookGuides.map((guide,i)=><button type="button" key={guide.slug} onClick={()=>void run(async()=>{
   const response=await fetch('/samples/'+guide.file);
   if(!response.ok)throw Error('Could not load the example. Try choosing your own workbook.');
   return new File([await response.blob()],guide.file);
  })}>Try example {i+1}: {i===0?'Hidden tabs':'Formula counts'}</button>)}
  <button type="button" disabled={!busy&&!data&&!error} onClick={()=>{request.current++;setData(null);setError('');setStatus('');setBusy(false);}}>Clear</button>
  </div>
  <p role="status">{status}</p>
  {error&&<p role="alert">{error}</p>}
  {data&&<section aria-labelledby="xlsx-results">
   <h2 id="xlsx-results">Sheet inventory</h2>
   <p>{data.sheets.length} {data.sheets.length===1?'tab':'tabs'} · {data.sheets.filter(sheet=>sheet.visibility!=='visible').length} hidden or very hidden</p>
   <ul className="xlsx-sheets">{data.sheets.map((sheet,i)=><li key={i}>
    <strong><bdi>{sheet.name}</bdi></strong> · {visibility[sheet.visibility]}{sheet.grid?
     <p>{sheet.grid.cells} stored cells · {sheet.grid.formulaCells} formula cells · {sheet.grid.cells?'Bounds: row '+sheet.grid.maxRow+', column '+columnLabel(sheet.grid.maxColumn):'No stored cells'}</p>:
     <p>{sheet.kind==='chartsheet'?'Chart sheet':'Other tab type'} · No worksheet grid inspected</p>}
   </li>)}</ul>
   <p>The JSON report includes tab names, visibility and counts. It does not include cell contents, cached values or formula text. Tab names can still be sensitive.</p>
   <button type="button" onClick={download}>Download report</button>
  </section>}
 </section>;
}
