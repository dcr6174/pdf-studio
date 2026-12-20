'use client';

import {useRef,useState} from 'react';
import {ArrowLeft,Download,FileUp,ShieldCheck} from 'lucide-react';
import {SHEETS,type SheetId} from '@/lib/poster-tiling';
import {exportFilename} from '@/lib/export-filename';
import {downloadLocal} from '@/lib/download-local';
import Link from './browser-link';
import './poster-tiler.css';

type Done={blob:Blob;name:string;sheets:number;columns:number;rows:number;pages:number;pageWidth:number;pageHeight:number};

const toMm=(points:number)=>Math.round((points/72)*25.4);
const millimetres=(width:number,height:number)=>toMm(width)+' × '+toMm(height)+' mm';
const MAX_DIAGRAM=64;

export function PosterTiler(){
  const [file,setFile]=useState<File>();
  const [sheet,setSheet]=useState<SheetId>('a4');
  const [done,setDone]=useState<Done>();
  const [busy,setBusy]=useState(false);
  const [status,setStatus]=useState('');
  const [error,setError]=useState('');
  const [drag,setDrag]=useState(false);
  const picker=useRef<HTMLInputElement>(null);
  const run=useRef(0);

  async function tile(next:File,target:SheetId){
    const id=++run.current;
    setBusy(true);setError('');setStatus('Splitting the page…');
    try{
      const {tilePdf}=await import('@/lib/poster-tiling');
      const bytes=new Uint8Array(await next.arrayBuffer());
      const out=await tilePdf(bytes,target);
      if(id!==run.current)return;
      setDone({blob:new Blob([out.bytes as BlobPart],{type:'application/pdf'}),
        name:exportFilename('Poster tiled',next.name,SHEETS[target].label),
        sheets:out.sheets,columns:out.columns,rows:out.rows,pages:out.pages,
        pageWidth:out.pageWidth,pageHeight:out.pageHeight});
      setStatus('');
    }catch(e){
      if(id!==run.current)return;
      setDone(undefined);setStatus('');
      setError(e instanceof Error?e.message:'Could not read this PDF. Save a fresh copy and try again.');
    }finally{
      if(id===run.current)setBusy(false);
    }
  }
  function open(next?:File){
    if(!next)return;
    if(!/\.pdf$/i.test(next.name)&&next.type!=='application/pdf'){
      setError('Choose a PDF. This tool splits a PDF page into printed sheets.');
      return;
    }
    setFile(next);setDone(undefined);
    void tile(next,sheet);
  }
  function pickSheet(next:SheetId){
    if(next===sheet)return;
    setSheet(next);setDone(undefined);
    if(file)void tile(file,next);
  }
  function reset(){
    run.current+=1;
    setFile(undefined);setDone(undefined);setStatus('');setError('');setBusy(false);
  }
  const cells=done?done.columns*done.rows:0;
  return <main className="pt-main">
    <nav><Link href="/tools"><ArrowLeft size={16}/> PDF tools</Link></nav>
    <header>
      <h1>Poster Tiler</h1>
      <p>One oversized page in, ordinary sheets out, at true size.</p>
    </header>
    <input hidden type="file" aria-label="Choose a PDF" ref={picker} accept=".pdf,application/pdf" disabled={busy}
      onChange={e=>{open(e.target.files?.[0]);e.target.value='';}}/>
    {!file?<section className="pt-drop" data-drag={drag}
      onDragOver={e=>{e.preventDefault();setDrag(true);}}
      onDragLeave={()=>setDrag(false)}
      onDrop={e=>{e.preventDefault();setDrag(false);open(e.dataTransfer.files[0]);}}>
      <div className="pt-art" aria-hidden="true"><span/><span/><span/><span/></div>
      <h2>Drop the PDF page here</h2>
      <p>A2, A1 or A0 poster, a site plan, a sewing pattern: anything larger than the paper in your printer.</p>
      <button className="pt-cta" disabled={busy} onClick={()=>picker.current?.click()}><FileUp size={20}/>Choose PDF</button>
      <small>Nothing leaves this device. Crop marks and a 5 mm overlap come with every sheet.</small>
    </section>:<div className="pt-workspace">
      <section className="pt-sheet" aria-label="Sheets">
        <div className="pt-file"><strong title={file.name}>{file.name}</strong>
          <button disabled={busy} onClick={reset}>Change PDF</button></div>
        <fieldset disabled={busy}>
          <legend>Printer paper</legend>
          <div className="pt-sizes">
            {(Object.keys(SHEETS) as SheetId[]).map(id=><button key={id} type="button"
              aria-pressed={sheet===id} onClick={()=>pickSheet(id)}>
              {SHEETS[id].label}<small>{millimetres(SHEETS[id].width,SHEETS[id].height)}</small>
            </button>)}
          </div>
        </fieldset>
        {done&&<>
          <div className="pt-plan">
            {cells>0&&cells<=MAX_DIAGRAM?<div className="pt-grid" aria-hidden="true"
              style={{gridTemplateColumns:'repeat('+done.columns+',1fr)',gridTemplateRows:'repeat('+done.rows+',1fr)',
                aspectRatio:done.pageWidth+' / '+done.pageHeight}}>
              {Array.from({length:cells},(_,i)=><span key={i}/>)}
            </div>:null}
            <p><strong>{done.columns} × {done.rows}</strong> = {done.sheets} {SHEETS[sheet].label} {done.sheets===1?'sheet':'sheets'}</p>
            <p>{millimetres(done.pageWidth,done.pageHeight)} page, printed at 100% and joined by the overlap.</p>
            {done.pages>1&&<p>All {done.pages} pages are tiled in order, {done.columns} × {done.rows} for each.</p>}
          </div>
          <button className="pt-cta" disabled={busy} onClick={()=>{void downloadLocal(done.blob,done.name);setStatus('Download started.');}}>
            <Download size={18}/>Download sheets</button>
        </>}
      </section>
      <aside className="pt-guide">
        <h2>Printing the sheets</h2>
        <ol>
          <li>Print the file at <strong>100%</strong> or <strong>Actual size</strong>. Turn off Fit to page; scaling breaks the join.</li>
          <li>Trim one edge of each sheet along the crop marks and butt them together using the overlap as your guide.</li>
          <li>Tape the back of the joins, then trim the outer edges last.</li>
        </ol>
        <p>Sheets come out in reading order: left to right, top to bottom.</p>
      </aside>
    </div>}
    <div className="pt-status" role="status">{status}</div>
    {error&&<p className="pt-error" role="alert">{error}</p>}
    <footer><p><ShieldCheck size={19}/>Split in your browser. The file is never uploaded.</p>
      <p>One job: a page too big for your printer becomes a grid of sheets. Resizing, cropping and page order stay in the tools built for them.</p></footer>
  </main>;
}
