'use client';

import {useRef,useState} from 'react';
import {Clipboard,Download,FlaskConical,RotateCcw} from 'lucide-react';
import {downloadLocal} from '@/lib/download-local';
import type {Utility} from '@/lib/everyday-tools';

export function BatchConverter({from,to,value,onChange,convert}:{from:Utility;to:Utility;value:string;onChange:(value:string)=>void;convert:(tool:Utility,value:string)=>{answer:string;error:string}}){
 const [status,setStatus]=useState('');
 const fallback=useRef<HTMLTextAreaElement>(null);
 const lines=value.split(/\r?\n/).map((source,index)=>({source:source.trim(),index:index+1})).filter(row=>row.source);
 const tooMany=lines.length>200;
 const rows=tooMany?[]:lines.map(row=>({...row,...convert(from,row.source)}));
 const errors=rows.filter(row=>row.error).length;
 const tsv=rows.length&&!errors?[[from.label,to.label],...rows.map(row=>[row.source,row.answer])].map(row=>row.join('\t')).join('\n'):'';
 function change(next:string){onChange(next);setStatus('');}
 async function copy(){
  try{await navigator.clipboard.writeText(tsv);setStatus('Table copied.');}
  catch{setStatus('Select and copy the table below.');requestAnimationFrame(()=>fallback.current?.select());}
 }
 async function save(){
  try{setStatus(await downloadLocal(new Blob([tsv],{type:'text/tab-separated-values;charset=utf-8'}),'pdf-studio-'+from.slug+'.tsv'));}
  catch{setStatus('Could not save the file. Try copying the table.');}
 }
 return <div className="unit-batch">
  <section className="unit-pane">
   <label htmlFor="unit-list">{from.label}</label>
   <textarea id="unit-list" maxLength={12000} spellCheck={false} value={value} placeholder={'1\n5\n10'} onChange={e=>change(e.target.value)}/>
   <p>One number per line, up to 200 values. Use a dot for decimals.</p>
   <div className="unit-actions">
    <button type="button" onClick={()=>change('1\n5\n10\n25\n100')}><FlaskConical size={16}/>Try sample</button>
    <button type="button" disabled={!value} onClick={()=>change('')}><RotateCcw size={16}/>Clear</button>
   </div>
  </section>
  <section className="unit-pane unit-result" data-ready={!!tsv}>
   <div className="unit-table"><table><thead><tr><th>Line</th><th>{from.label}</th><th>{to.label}</th></tr></thead>
    <tbody>{rows.map(row=><tr key={row.index}><td>{row.index}</td><td>{row.source}</td><td>{row.error?<span className="unit-invalid">{row.error}</span>:row.answer}</td></tr>)}</tbody>
   </table></div>
   <p role="status">{status||(tooMany?'Use 200 values or fewer.':errors?'Correct the marked values before exporting.':rows.length?rows.length+' converted.':'Paste a column to convert it.')}</p>
   {status.startsWith('Select')&&<textarea ref={fallback} aria-label="Table to copy" readOnly value={tsv}/>}
   <div className="unit-actions">
    <button type="button" disabled={!tsv} onClick={copy}><Clipboard size={16}/>Copy table</button>
    <button type="button" disabled={!tsv} onClick={save}><Download size={16}/>Save TSV</button>
   </div>
  </section>
 </div>;
}
