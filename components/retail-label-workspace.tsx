'use client';
import {useRef,useState} from 'react';
import {exportRetailSheet,makeRetailSheet,RETAIL_LABEL_HEIGHT,RETAIL_LABEL_WIDTH,type RetailSheet} from '@/lib/retail-label';
import {retailSheetPapers,retailSheetGuides} from '@/lib/retail-label-info';
import {SCALE_MM} from '@/lib/linear-barcode';

export function RetailLabelWorkspace(){
 const [paper,setPaper]=useState<keyof typeof retailSheetPapers>('a4'),[input,setInput]=useState('');
 const [sheet,setSheet]=useState<RetailSheet|null>(null),[notice,setNotice]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const revision=useRef(0);
 function reset(){revision.current++;setSheet(null);setNotice('');setError('');setBusy(false);}
 function run(value:string,stock:keyof typeof retailSheetPapers){
  reset();
  try{const next=makeRetailSheet(value,stock);setSheet(next);setNotice('Preview ready.');}
  catch(e){setError(e instanceof Error?e.message:'Could not prepare the labels.');}
 }
 async function download(){
  if(!sheet)return;
  const current=revision.current;
  setBusy(true);setError('');setNotice('');
  try{
   const bytes=await exportRetailSheet(sheet);if(current!==revision.current)return;
   const url=URL.createObjectURL(new Blob([new Uint8Array(bytes)],{type:'application/pdf'}));
   const link=document.createElement('a');link.href=url;link.download='pdf-studio-retail-label-sheet-'+sheet.paper+'.pdf';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
   setNotice('PDF download started.');
  }catch(e){if(current===revision.current)setError(e instanceof Error?e.message:'Could not download the PDF.');}
  finally{if(current===revision.current)setBusy(false);}
 }
 return <section className="retail-work" aria-label="Retail label workspace">
  <form className="retail-panel" onSubmit={e=>{e.preventDefault();run(input,paper);}}>
   <h2>Set up your sheet</h2>
   <label>Paper<select value={paper} onChange={e=>{reset();setPaper(e.target.value as keyof typeof retailSheetPapers);}}>
    {Object.entries(retailSheetPapers).map(([value,item])=><option key={value} value={value}>{item.label}</option>)}
   </select></label>
   <label htmlFor="retail-lines">Barcodes and copies</label>
   <p id="retail-help">One item per line: type EAN13 or UPCA, a space, the digits, then the number of copies. Omit copies for one label. Example: <code>UPCA 036000291452 2</code>. Keep leading zeroes.</p>
   <textarea id="retail-lines" aria-describedby="retail-help" maxLength={12000} value={input} spellCheck={false} autoCapitalize="off" autoCorrect="off" onChange={e=>{reset();setInput(e.target.value);}}/>
   <div className="retail-actions">
    {retailSheetGuides.map((g,i)=><button type="button" key={g.slug} onClick={()=>{setPaper(g.paper);setInput(g.input);run(g.input,g.paper);}}>Try example {i+1}</button>)}
    <button type="button" onClick={()=>{reset();setInput('');}}>Clear</button>
    <button type="submit" className="retail-primary" disabled={!input.trim()}>Preview labels</button>
   </div>
   {error&&<p role="alert">{error}</p>}
   <p role="status">{notice}</p>
  </form>
  {sheet&&<section className="retail-panel" aria-labelledby="retail-preview">
   <h2 id="retail-preview">First page preview</h2>
   <p>{sheet.count} {sheet.count===1?'label':'labels'} · {sheet.pages.length} {sheet.pages.length===1?'page':'pages'} · {retailSheetPapers[sheet.paper].label}</p>
   <svg className="retail-preview" viewBox={`0 0 ${sheet.geometry.width} ${sheet.geometry.height}`} role="img" aria-label="First page layout; print from the PDF">
    <rect width={sheet.geometry.width} height={sheet.geometry.height} fill="white"/>
    {sheet.pages[0].map((code,i)=>{
     const {left,top,symbolLeft,symbolTop}=sheet.geometry.location(i);
     return <g key={i}><rect x={left} y={top} width={RETAIL_LABEL_WIDTH} height={RETAIL_LABEL_HEIGHT} fill="none" stroke="gray" strokeWidth=".15"/>
      <g transform={`translate(${symbolLeft} ${symbolTop}) scale(${SCALE_MM})`} fill="black">
       {code.bars.map(bar=><rect key={bar.x} x={bar.x} y={bar.y} width={1} height={bar.height}/>)}
       {code.text.map(digit=><text key={digit.x} x={digit.x} y={digit.y} textAnchor="middle" fontFamily="monospace" fontSize="7">{digit.digit}</text>)}
      </g></g>;
    })}
   </svg>
   <p>Print the PDF at Actual size (100%). Test a printed proof before making copies.</p>
   <button className="retail-primary" type="button" onClick={()=>void download()} disabled={busy}>{busy?'Preparing PDF…':'Download label PDF'}</button>
  </section>}
 </section>;
}
