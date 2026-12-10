'use client';

import {useRef, useState, useSyncExternalStore} from 'react';
import {nativeSaveToDownloads} from '@/lib/app-bridge';
import {
  MAX_CSV_BYTES, MAX_ROWS, SAMPLE_CSV, readCsv, buildChart, chartSvg, fmt, modes,
  type Dataset, type Mode,
} from '@/lib/csv-chart';

const subscribe=()=>()=>{};
export function CsvChartWorkspace(){
  const ready=useSyncExternalStore(subscribe,()=>true,()=>false);
  const [source,setSource]=useState('');
  const [dataset,setDataset]=useState<Dataset|null>(null);
  const [mode,setMode]=useState<Mode>('bar');
  const [x,setX]=useState(0);
  const [y,setY]=useState(1);
  const [active,setActive]=useState(-1);
  const [error,setError]=useState('');
  const [fileBusy,setFileBusy]=useState(false);
  const [showValues,setShowValues]=useState(false);
  const fileVersion=useRef(0);
  const focus=useRef<HTMLHeadingElement>(null);
  function load(value:string){
    setSource(value);
    setError('');
    setDataset(null);
    setActive(-1);
  }
  function parse(value:string){
    try{
      const data=readCsv(value);
      setDataset(data);
      setX(0);
      const numericColumn=data.headers.findIndex((_,i)=>i>0&&data.rows.every(row=>row[i].trim()&&Number.isFinite(Number(row[i]))));
      setY(numericColumn<0?1:numericColumn);
      setActive(-1);
      setError('');
      if(window.matchMedia('(max-width: 760px)').matches)focus.current?.focus();
    }catch(cause){
      setDataset(null);
      setError(cause instanceof Error?cause.message:'Could not read the CSV.');
    }
  }
  async function readFile(file:File){
    const ticket=++fileVersion.current;
    setFileBusy(true);
    try{
      if(file.size>MAX_CSV_BYTES)throw Error('Use a UTF-8 CSV up to 256 KiB.');
      const contents=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
      if(ticket===fileVersion.current){load(contents);parse(contents);}
    }catch(cause){
      if(ticket===fileVersion.current){
        load('');
        setError(cause instanceof RangeError || cause instanceof TypeError?'This file is not valid UTF-8. Save it as UTF-8 CSV and try again.':cause instanceof Error?cause.message:'Could not open the file.');
      }
    }finally{if(ticket===fileVersion.current)setFileBusy(false);}
  }
  let chart:ReturnType<typeof buildChart>|null=null, plotError='';
  if(dataset){
    try{chart=buildChart(dataset,mode,x,y);}
    catch(cause){plotError=cause instanceof Error?cause.message:'Could not chart these columns.';}
  }
  const svg=chart?chartSvg(chart,active):'';
  async function download(){
    if(!svg)return;
    const blob=new Blob([svg],{type:'image/svg+xml;charset=utf-8'});
    const filename='pdf-studio-csv-chart.svg';
    if(await nativeSaveToDownloads(blob,filename))return;
    const url=URL.createObjectURL(blob);
    const link=Object.assign(document.createElement('a'),{href:url,download:filename});
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),60_000);
  }

  return <div className="csv-chart-grid">
    <form className="csv-chart-card csv-chart-input" onSubmit={event=>{event.preventDefault();parse(source);}}>
      <h2>1. Add your data</h2>
      <label className="csv-chart-file">Choose a CSV file
        <input type="file" accept=".csv,text/csv" disabled={!ready||fileBusy} onChange={event=>{
          const file=event.target.files?.[0];
          if(file)void readFile(file);
          event.target.value='';
        }}/>
      </label>
      <label htmlFor="csv-chart-source">Or paste CSV</label>
      <p id="csv-chart-help">Use comma-separated UTF-8 with a header row. Up to {MAX_ROWS} data rows, 32 columns and 256 KiB. Use a decimal point in numbers.</p>
      <textarea id="csv-chart-source" value={source} rows={7} maxLength={MAX_CSV_BYTES} disabled={!ready}
        aria-describedby="csv-chart-help" autoComplete="off" autoCapitalize="none" spellCheck={false}
        onChange={event=>{fileVersion.current++;setFileBusy(false);load(event.target.value);}}/>
      <div className="csv-chart-actions">
        <button type="button" disabled={!ready||fileBusy} onClick={()=>{load(SAMPLE_CSV);parse(SAMPLE_CSV);}}>Try a sample</button>
        <button type="submit" className="csv-chart-primary" disabled={!ready||fileBusy}>Read CSV</button>
      </div>
      {error&&<p role="alert" className="csv-chart-error">{error}</p>}
    </form>
    <section className="csv-chart-card csv-chart-result" aria-labelledby="csv-chart-result-title">
      <h2 id="csv-chart-result-title" tabIndex={-1} ref={focus}>2. Explore your chart</h2>
      {!dataset&&<p>Add a CSV or try the sample to get started.</p>}
      {dataset&&<>
        <div className="csv-chart-options">
          <label>Chart type<select value={mode} onChange={event=>{setMode(event.target.value as Mode);setActive(-1);}}>
            {Object.entries(modes).map(([key,title])=><option key={key} value={key}>{title}</option>)}
          </select></label>
          {mode!=='histogram'&&<label>{mode==='scatter'?'X value':'Labels'}<select value={x} onChange={event=>{setX(Number(event.target.value));setActive(-1);}}>
            {dataset.headers.map((title,index)=><option key={index} value={index}>{title} (column {index+1})</option>)}
          </select></label>}
          <label>{mode==='scatter'?'Y value':'Values'}<select value={y} onChange={event=>{setY(Number(event.target.value));setActive(-1);}}>
            {dataset.headers.map((title,index)=><option key={index} value={index}>{title} (column {index+1})</option>)}
          </select></label>
        </div>
        {plotError&&<p role="alert" className="csv-chart-error">{plotError}</p>}
        {chart&&<>
          <div className="csv-chart-paper" aria-hidden="true" dangerouslySetInnerHTML={{__html:svg}}/>
          <p>Preview of the {modes[mode].toLowerCase()} chart. Select a value to highlight it, or check the exact numbers in the table.</p>
          {mode==='histogram'&&<p>Bins include their lower bound; only the final bin includes its upper bound.</p>}
          <div className="csv-chart-actions csv-chart-output">
            <button type="button" className="csv-chart-primary" onClick={()=>void download()}>Download SVG</button>
            <button type="button" onClick={()=>window.print()}>Print chart</button>
          </div>
          <div className="csv-chart-inspect">
            <label>Highlight a value<select value={active} onChange={event=>setActive(Number(event.target.value))}>
              <option value={-1}>None</option>
              {chart.rows.map((row,index)=><option key={index} value={index}>{row.label}: {fmt(row.value)}</option>)}
            </select></label>
            <button type="button" aria-expanded={showValues} aria-controls="csv-chart-values" onClick={()=>setShowValues(v=>!v)}>{showValues?'Hide exact values':'Show exact values'}</button>
          </div>
          <div id="csv-chart-values" className="csv-chart-table" hidden={!showValues}>
            <table><caption>Chart values</caption><thead><tr>
              <th scope="col">{mode==='histogram'?'Range':mode==='scatter'?'Row':chart.axisX}</th>
              {mode==='scatter'&&<th scope="col">{chart.axisX}</th>}<th scope="col">{chart.axisY}</th>
            </tr></thead><tbody>{chart.rows.map((row,index)=><tr key={index}>
              <th scope="row">{row.label}</th>{mode==='scatter'&&<td>{row.x}</td>}<td>{row.value}</td>
            </tr>)}</tbody></table>
          </div>
        </>}
      </>}
    </section>
  </div>;
}
