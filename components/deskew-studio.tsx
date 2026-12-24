'use client';

import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,ChevronLeft,ChevronRight,Download,FileUp,MoveHorizontal,ScanLine,ScanText,ShieldCheck,SlidersHorizontal} from 'lucide-react';
import {angleLimit,deskewScale,type SkewReading} from '@/lib/deskew';
import type {ScanPreview} from '@/lib/deskew-pdf';
import {exportFilename} from '@/lib/export-filename';
import {downloadLocal} from '@/lib/download-local';
import {activateHandoff,putHandoff} from '@/lib/file-handoff';
import Link from './browser-link';
import Image from './browser-image';
import './deskew-studio.css';

type Review={file:File;pages:ScanPreview[];angles:number[]};
const messages:Record<SkewReading['state'],string>={
  detected:'Tilt detected from the lines of text.',
  straight:'This page already looks straight.',
  uncertain:'No clear lines found. Check this page manually.',
  protected:'This page contains annotations or form fields and will stay unchanged.',
};
const degrees=(n:number)=>(n>0?'+':'')+n.toFixed(2).replace(/0$/,'')+'°';
function Preview({page,angle}:{page:ScanPreview;angle:number}){
  const [url,setURL]=useState('');
  useEffect(()=>{
    const src=URL.createObjectURL(page.image);
    queueMicrotask(()=>setURL(src));
    return ()=>URL.revokeObjectURL(src);
  },[page]);
  return <div className="ds-paper" style={{aspectRatio:page.width/page.height,
    width:'min(100%, '+(page.width/page.height*60)+'vh)'}}>
    {url&&<Image src={url} alt="Selected scan preview" style={{
      transform:'rotate('+angle+'deg) scale('+deskewScale(page.width,page.height,angle)+')'
    }}/>}
  </div>;
}

export function DeskewStudio(){
  const [review,setReview]=useState<Review>();
  const [index,setIndex]=useState(0),[before,setBefore]=useState(false),[lines,setLines]=useState(true);
  const [drag,setDrag]=useState(false),[status,setStatus]=useState(''),[error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const picker=useRef<HTMLInputElement>(null),job=useRef<AbortController|null>(null);
  useEffect(()=>()=>job.current?.abort(),[]);
  const page=review?.pages[index],angle=review?.angles[index]??0;
  const count=review?.angles.filter(a=>a!==0).length??0;
  const locked=page?.state==='protected';
  function update(value:number,all=false){
    if(!review||!Number.isFinite(value))return;
    const next=Math.round(Math.max(-angleLimit,Math.min(angleLimit,value))*20)/20;
    setReview({...review,angles:review.angles.map((a,i)=>
      (all||i===index)&&review.pages[i].state!=='protected'?next:a)});
    setStatus('');setError('');setBefore(false);
  }
  function move(to:number){setIndex(to);setBefore(false);}
  async function run(message:string,action:(signal:AbortSignal)=>Promise<string>){
    if(job.current)return;
    const controller=new AbortController();
    job.current=controller;setBusy(true);setError('');setStatus(message);
    try{
      const notice=await action(controller.signal);
      if(!controller.signal.aborted)setStatus(notice);
    }catch(e){
      setStatus('');
      if(!controller.signal.aborted)setError(e instanceof Error?e.message:'Could not process this PDF. Choose another scan.');
    }finally{
      if(job.current===controller){setBusy(false);job.current=null;}
    }
  }
  function open(file?:File){
    if(!file)return;
    void run('Opening PDF…',async signal=>{
      if(!/\.pdf$/i.test(file.name)&&file.type!=='application/pdf')throw Error('Choose a PDF scan.');
      const {inspectScan}=await import('@/lib/deskew-pdf');
      const pages=await inspectScan(file,signal,(n,total)=>setStatus('Checking page '+n+' of '+total+'…'));
      signal.throwIfAborted();
      setReview({file,pages,angles:pages.map(p=>p.angle)});
      move(0);
      return pages.some(p=>p.state==='uncertain')?'Check pages marked for review before saving.':'';
    });
  }
  function save(ocr:boolean){
    if(!review)return;
    void run('Preparing PDF…',async signal=>{
      const {straightenPDF}=await import('@/lib/deskew-pdf');
      const blob=count?await straightenPDF(review.file,review.angles,signal):review.file;
      signal.throwIfAborted();
      const name=exportFilename('Deskewed',review.file.name);
      if(!ocr)return downloadLocal(blob,name);
      const file=new File([blob],name,{type:'application/pdf'});
      const ticket=await putHandoff(file,'/tools/ocr-pdf');
      signal.throwIfAborted();
      activateHandoff(ticket);
      window.location.assign(ticket.path);
      return 'Opening OCR…';
    });
  }
  return <main className="ds-main">
    <nav><Link href="/tools"><ArrowLeft size={16}/> PDF tools</Link>
      <Link href="/tools/ocr-pdf">Searchable PDF <ArrowRight size={16}/></Link></nav>
    <header><h1>Deskew PDF</h1>
      <p>Straighten tilted scans, one page at a time or all at once.</p>
    </header>
    <input hidden type="file" aria-label="Choose scanned PDF" ref={picker} accept=".pdf,application/pdf" disabled={busy}
      onChange={e=>{open(e.target.files?.[0]);e.target.value='';}}/>
    {!review||!page?<section className="ds-upload" data-drag={drag}
      onDragOver={e=>{e.preventDefault();setDrag(true);}} onDragLeave={()=>setDrag(false)}
      onDrop={e=>{e.preventDefault();setDrag(false);open(e.dataTransfer.files[0]);}}>
      <div className="ds-demo" aria-hidden="true"><span/><MoveHorizontal/><span/></div>
      <h2>Drop a scanned PDF here</h2>
      <p>Detect tilt up to 12° in either direction. Review each correction before saving.</p>
      <button className="ds-cta" disabled={busy} onClick={()=>picker.current?.click()}><FileUp size={20}/>Choose PDF</button>
      <small>Up to 100 MB and 200 pages</small>
    </section>:<div className="ds-grid">
      <section className="ds-view" aria-label="Scan preview">
        <div className="ds-bar">
          <button disabled={!index} aria-label="Previous page" onClick={()=>move(index-1)}><ChevronLeft/></button>
          <select aria-label="Page" value={index} onChange={e=>move(Number(e.target.value))}>
            {review.pages.map((p,i)=><option key={i} value={i}>Page {i+1} / {review.pages.length} · {p.state==='protected'?'Locked':review.angles[i]?degrees(review.angles[i]):p.state==='uncertain'?'Review':'Unchanged'}</option>)}
          </select>
          <button disabled={index===review.pages.length-1} aria-label="Next page" onClick={()=>move(index+1)}><ChevronRight/></button>
        </div>
        <div className="ds-stage" data-lines={lines}>
          <Preview key={index} page={page} angle={before?0:angle}/>
        </div>
        <div className="ds-bar">
          <button aria-pressed={before} onClick={()=>setBefore(true)}>Original</button>
          <button aria-pressed={!before} onClick={()=>setBefore(false)}>Corrected</button>
          <button aria-pressed={lines} onClick={()=>setLines(!lines)}><ScanLine size={16}/>Guides</button>
        </div>
      </section>
      <aside className="ds-panel">
        <div className="ds-file"><strong title={review.file.name}>{review.file.name}</strong>
          <button disabled={busy} onClick={()=>{setReview(undefined);setError('');setStatus('');}}>Change PDF</button></div>
        <h2><SlidersHorizontal size={19}/> Page {index+1} correction</h2>
        <p>{messages[page.state]}</p>
        <fieldset disabled={busy||locked}>
          <div className="ds-bar">
            <button aria-label="Turn left 0.1 degrees" onClick={()=>update(angle-.1)}>−</button>
            <output aria-live="polite">{degrees(angle)}</output>
            <button aria-label="Turn right 0.1 degrees" onClick={()=>update(angle+.1)}>+</button>
          </div>
          <input aria-label="Correction angle in degrees" type="range" min={-angleLimit} max={angleLimit} step={.05}
            value={angle} onChange={e=>update(Number(e.target.value))}/>
          <div className="ds-bar">
            <button onClick={()=>update(page.angle)}>Auto {degrees(page.angle)}</button>
            <button onClick={()=>update(0)}>Reset to 0°</button>
          </div>
          <button onClick={()=>update(angle,true)}>Apply this angle to all editable pages</button>
        </fieldset>
        <button className="ds-plain" disabled={busy} onClick={()=>{
          setReview({...review,angles:review.pages.map(p=>p.angle)});setBefore(false);setStatus('');setError('');
        }}>Restore all automatic angles</button>
        <div className="ds-save">
          <strong>{count} of {review.pages.length} pages will change</strong>
          <button className="ds-cta" disabled={busy||!count} onClick={()=>save(false)}><Download size={18}/>Download PDF</button>
          <button disabled={busy} onClick={()=>save(true)}><ScanText size={18}/>Continue to OCR</button>
        </div>
      </aside>
    </div>}
    <div className="ds-status" role="status">{status}
      {busy&&<button onClick={()=>{job.current?.abort();setStatus('Stopped. Your original is unchanged.');}}>Cancel</button>}
    </div>
    {error&&<p className="ds-error" role="alert">{error}</p>}
    <footer><p><ShieldCheck size={19}/>Processed in your browser. Your original stays on this device.</p>
      <p>Corrected pages fit inside the original sheet without cutting off corners. Existing text and images stay together. Guides appear only in the preview.</p>
      <p>Blank or unclear pages start at 0°. Pages with annotations stay unchanged. Use an unsigned, unlocked copy.</p>
    </footer>
    <details className="ds-guide">
      <summary>How to straighten a scan before OCR</summary>
      <div id="deskew-guide">
        <ol>
          <li>Choose your PDF. The page list shows a suggested correction for each page. Start with any page marked <strong>Review</strong>.</li>
          <li>Turn on <strong>Guides</strong> and compare a long line of text with a blue line. Switch between <strong>Original</strong> and <strong>Corrected</strong> to check the tilt.</li>
          <li>If the text rises to the right, tap <strong>+</strong> to turn the page clockwise. If it falls to the right, tap <strong>−</strong>. Each tap turns the page by 0.1°. Leave blank pages at 0°.</li>
          <li>Check the corners and the smallest text. Choose <strong>Download PDF</strong> to keep a local copy or <strong>Continue to OCR</strong> to add searchable text.</li>
        </ol>
        <p>For a sideways page, <Link href="/tools/rotate-pdf">rotate the PDF</Link> first. Deskew corrects small tilts up to 12° and cannot flatten curved book pages.</p>
      </div>
    </details>
  </main>;
}
