'use client';
import {useRef,useState} from 'react';
import {csvKeyGuides} from '@/lib/csv-key-reconcile-info';
import {parseReconcileCsv,readReconcileCsv,reconcileCsv,type ParsedCsv} from '@/lib/csv-key-reconcile';

type InputState={table:ParsedCsv; label:string; key:number};
type Side='expected'|'observed';
type Result=ReturnType<typeof reconcileCsv>;
export function CsvKeyWorkspace(){
 const [expected,setExpected]=useState<InputState|null>(null),[observed,setObserved]=useState<InputState|null>(null);
 const [error,setError]=useState(''),[loading,setLoading]=useState<Side|null>(null),[result,setResult]=useState<Result|null>(null);
 const version=useRef(0);
 const select=(side:Side)=>side==='expected'?setExpected:setObserved;
 function clear(){version.current++;setLoading(null);setExpected(null);setObserved(null);setResult(null);setError('');}
 async function choose(side:Side,file:File){
  const id=++version.current;
  select(side)(null);setResult(null);setError('');setLoading(side);
  try{
   const table=await readReconcileCsv(file);
   if(id===version.current)select(side)({table,label:file.name,key:-1});
  }catch(cause){
   if(id===version.current)setError((side==='expected'?'Expected: ':'Observed: ')+(cause instanceof Error?cause.message:'Could not read the CSV.'));
  }finally{if(id===version.current)setLoading(null);}
 }
 function sample(index:number){
  clear();
  const g=csvKeyGuides[index],a=parseReconcileCsv(g.reference),b=parseReconcileCsv(g.observed);
  setExpected({table:a,label:'expected.csv',key:a.headers.indexOf(g.referenceKey)});
  setObserved({table:b,label:'observed.csv',key:b.headers.indexOf(g.observedKey)});
 }
 function changeKey(side:Side,key:number){
  select(side)(current=>current&&({...current,key}));setResult(null);setError('');
 }
 function run(){
  if(!expected||!observed)return;
  try{setResult(reconcileCsv(expected.table,expected.key,observed.table,observed.key));setError('');}
  catch(cause){setResult(null);setError(cause instanceof Error?cause.message:'Could not compare these files.');}
 }
 function download(){
  if(!result)return;
  const blob=new Blob([JSON.stringify(result,null,2)+'\n'],{type:'application/json;charset=utf-8'});
  const url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download='pdf-studio-csv-reconciliation.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
 }
 return <>
  <form className="key-card" onSubmit={e=>{e.preventDefault();run();}}>
   <h2>Compare two lists</h2><p>Use UTF-8 CSV with headers, up to 2 MiB and 10,000 data records per file.</p>
   <div className="key-inputs">{(['expected','observed'] as const).map(side=>{
    const label=side==='expected'?'Expected':'Observed', data=side==='expected'?expected:observed;
    return <fieldset className="key-field" key={side} disabled={loading!==null}><legend>{label}</legend>
     <label>{label} CSV<input aria-label={label+' CSV'} type="file" accept=".csv,text/csv" onChange={e=>{const file=e.target.files?.[0];if(file)void choose(side,file);e.target.value='';}}/></label>
     {data&&<><span className="key-filename">{data.label} · {data.table.rows.length.toLocaleString()} data records</span>
      <label>{label} key<select aria-label={label+' key'} value={data.key} onChange={e=>changeKey(side,Number(e.target.value))}>
       <option value="-1">Choose an ID column</option>{data.table.headers.map((name,i)=><option key={i} value={i}>{name}</option>)}
      </select></label></>}
    </fieldset>;
   })}</div>
   {error&&<p role="alert" className="key-error">{error}</p>}
   {loading&&<p role="status">Reading the {loading} file…</p>}
   <div className="key-actions"><button className="key-primary" type="submit" disabled={loading!==null||!expected||expected.key<0||!observed||observed.key<0}>Reconcile records</button>
    <button type="button" onClick={()=>sample(0)}>Try stock sample</button><button type="button" onClick={()=>sample(1)}>Try attendance sample</button>
    <button type="button" onClick={clear}>Clear</button></div>
  </form>
  {result&&<section className="key-card" aria-labelledby="key-result"><h2 id="key-result">Reconciliation report</h2>
   <p role="status">{result.matchedRows.toLocaleString()} matched · {result.shortRows.toLocaleString()} short · {result.extraRows.toLocaleString()} extra</p>
   {!result.differences.length?<p>Counts match for every key.</p>:<div className="key-table" tabIndex={0} role="region" aria-label="Record differences">
    <table><thead><tr><th scope="col">Key</th><th scope="col">Expected</th><th scope="col">Observed</th><th scope="col">Difference</th></tr></thead>
     <tbody>{result.differences.slice(0,50).map(({key,expected,observed,delta})=><tr key={key}><th scope="row"><bdi>{key}</bdi></th><td>{expected}</td><td>{observed}</td><td>{delta>0?'Extra '+delta:'Short '+(-delta)}</td></tr>)}</tbody>
    </table>
   </div>}
   {result.differences.length>50&&<p>Showing 50 of {result.differences.length.toLocaleString()} differing keys. The download includes every difference.</p>}
   <button type="button" onClick={download}>Download JSON report</button>
  </section>}
 </>;
}
