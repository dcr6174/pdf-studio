'use client';

import {useRef,useState} from 'react';
import {ArrowLeft,Download,FileUp,ShieldCheck,Type} from 'lucide-react';
import {flowLines,paginate,type SourcePage} from '@/lib/large-print';
import {SHEETS,type SheetId} from '@/lib/poster-tiling';
import {downloadLocal} from '@/lib/download-local';
import Link from './browser-link';
import './large-print-pdf.css';

const SIZES = [{pt: 18, label: 'Large', note: '18 pt'}, {pt: 24, label: 'Extra large', note: '24 pt'}, {pt: 30, label: 'Huge', note: '30 pt'}];
const MARGIN = 56;

export function LargePrintPdf(){
  const [file,setFile]=useState<File>();
  const [size,setSize]=useState(24);
  const [sheet,setSheet]=useState<SheetId>('a4');
  const [busy,setBusy]=useState(false);
  const [status,setStatus]=useState('');
  const [error,setError]=useState('');
  const [done,setDone]=useState<{pages:number;words:number;bytes:number;name:string;blob:Blob}|undefined>();
  const picker=useRef<HTMLInputElement>(null);
  const run=useRef(0);

  async function readPages(source: File): Promise<SourcePage[]>{
    const {renderer}=await import('@/lib/pdf-engine');
    const doc=await renderer(new Uint8Array(await source.arrayBuffer()));
    try{
      const pages: SourcePage[]=[];
      for(let index=1;index<=doc.numPages;index+=1){
        const page=await doc.getPage(index);
        const content=await page.getTextContent();
        const blocks:string[]=[];
        let current='';
        for(const item of content.items){
          if(!('str' in item))continue;
          current+=item.str;
          if('hasEOL' in item&&item.hasEOL){blocks.push(current);current='';}
          else current+=' ';
        }
        if(current.trim())blocks.push(current);
        pages.push({page:index,paragraphs:blocks.map((block)=>block.replace(/\s+/g,' ').trim()).filter(Boolean)});
        page.cleanup();
      }
      return pages;
    }finally{
      await doc.destroy();
    }
  }

  async function build(source: File,target: number,paper: SheetId){
    const id=++run.current;
    setBusy(true);setError('');setStatus('Reading the text…');setDone(undefined);
    try{
      const pages=await readPages(source);
      if(id!==run.current)return;
      const words=pages.reduce((total,page)=>total+page.paragraphs.join(' ').split(/\s+/).filter(Boolean).length,0);
      if(!words)throw new Error('No selectable text in this PDF. A scan has to be made searchable first; the OCR tool does that.');
      setStatus('Laying out '+words.toLocaleString()+' words…');
      const {PDFDocument,StandardFonts}=await import('pdf-lib');
      const pdf=await PDFDocument.create();
      const font=await pdf.embedFont(StandardFonts.Helvetica);
      const {width,height}=SHEETS[paper];
      const measure=(text:string)=>font.widthOfTextAtSize(text,target);
      const lines=flowLines(pages,{maxWidth:width-MARGIN*2,fontSize:target,measure});
      const lineHeight=Math.round(target*1.45);
      const pagesOfLines=paginate(lines,{lineHeight,pageHeight:height,top:MARGIN,bottom:MARGIN});
      for(const [index,linesOfPage] of pagesOfLines.entries()){
        const page=pdf.addPage([width,height]);
        let y=height-MARGIN;
        for(const line of linesOfPage){
          y-=line.gapBefore;
          const marker=/^Page \d+$/.test(line.text);
          page.drawText(line.text,{x:MARGIN,y:y-target,size:target,font,color:marker?undefined:undefined,opacity:1});
          y-=lineHeight;
        }
        page.drawText(String(index+1)+' / '+pagesOfLines.length,{x:width-MARGIN-40,y:MARGIN/2,size:9,font});
      }
      const bytes=await pdf.save();
      if(id!==run.current)return;
      const stem=source.name.replace(/\.[^.]+$/,'').replace(/[<>:"/\\|?*]+/g,' ').trim()||'document';
      setDone({pages:pagesOfLines.length,words,bytes:bytes.length,name:stem+' - pdf-studio.in - Large print '+target+'pt.pdf',blob:new Blob([bytes as BlobPart],{type:'application/pdf'})});
      setStatus('');
    }catch(e){
      if(id!==run.current)return;
      setStatus('');
      setError(e instanceof Error?e.message:'Could not reflow this PDF. Try another file.');
    }finally{
      if(id===run.current)setBusy(false);
    }
  }

  function open(next?:File){
    if(!next)return;
    if(!/\.pdf$/i.test(next.name)&&next.type!=='application/pdf'){setError('Choose a PDF.');return;}
    setFile(next);
    void build(next,size,sheet);
  }

  return <main className="lp-main">
    <nav><Link href="/tools"><ArrowLeft size={16}/> PDF tools</Link></nav>
    <input hidden type="file" aria-label="Choose a PDF" ref={picker} accept=".pdf,application/pdf" disabled={busy}
      onChange={(e)=>{open(e.target.files?.[0]);e.target.value='';}}/>
    {!file?<section className="lp-drop">
      <div className="lp-art" aria-hidden="true"><Type size={44}/></div>
      <h2>Drop a PDF to read in large print</h2>
      <p>The text is reflowed at 18, 24 or 30 pt onto new pages. Images, tables and the original layout stay behind.</p>
      <button className="lp-cta" disabled={busy} onClick={()=>picker.current?.click()}><FileUp size={20}/>Choose PDF</button>
    </section>:<div className="lp-workspace">
      <section className="lp-card">
        <div className="lp-file"><strong title={file.name}>{file.name}</strong>
          <button disabled={busy} onClick={()=>{setFile(undefined);setDone(undefined);setError('');setStatus('');}}>Change PDF</button></div>
        <fieldset disabled={busy}><legend>Text size</legend>
          <div className="lp-sizes">{SIZES.map((entry)=><button key={entry.pt} aria-pressed={size===entry.pt}
            onClick={()=>{setSize(entry.pt);void build(file,entry.pt,sheet);}}>
            {entry.label}<small>{entry.note}</small></button>)}</div>
        </fieldset>
        <fieldset disabled={busy}><legend>Paper</legend>
          <div className="lp-sheets">{(Object.keys(SHEETS) as SheetId[]).map((id)=><button key={id} aria-pressed={sheet===id}
            onClick={()=>{setSheet(id);void build(file,size,id);}}>{SHEETS[id].label}</button>)}</div>
        </fieldset>
        {done&&<div className="lp-done">
          <p><strong>{done.pages} pages</strong> from {done.words.toLocaleString()} words at {size} pt.</p>
          <button className="lp-cta" onClick={()=>{void downloadLocal(done.blob,done.name);setStatus('Download started.');}}>
            <Download size={18}/>Download large print PDF</button>
        </div>}
      </section>
      <aside className="lp-note-card">
        <h2>What changes</h2>
        <ul>
          <li>Text is reflowed to the page width; words are never cut in half.</li>
          <li>Every output page starts with the page number it came from.</li>
          <li>Images, tables, form fields and colours are not carried over.</li>
          <li>A scan with no text layer needs OCR first.</li>
        </ul>
      </aside>
    </div>}
    <div className="lp-status" role="status">{status}</div>
    {error&&<p className="lp-error" role="alert">{error}</p>}
    <footer><p><ShieldCheck size={19}/> Reflowed in this browser. The file is never uploaded.</p></footer>
  </main>;
}
