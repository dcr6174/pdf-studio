'use client';
import {useState,useSyncExternalStore} from 'react';
import {nativeSaveToDownloads} from '@/lib/app-bridge';
import {buildOmr,exportOmrPdf,OMR_DEFAULT,OMR_PAPERS,OMR_SAMPLE,type OmrConfig} from '@/lib/omr-sheet';

const subscribe=()=>()=>{};
export function OmrSheetWorkspace(){
  const ready=useSyncExternalStore(subscribe,()=>true,()=>false);
  const [paper,setPaper]=useState<OmrConfig['paper']>(OMR_DEFAULT.paper);
  const [questions,setQuestions]=useState(String(OMR_DEFAULT.questions));
  const [choices,setChoices]=useState(OMR_DEFAULT.choices);
  const [title,setTitle]=useState(OMR_DEFAULT.title);
  const [page,setPage]=useState(0);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  let sheet:ReturnType<typeof buildOmr>|null=null, validation='';
  try{sheet=buildOmr({paper,questions:Number(questions),choices,title});}
  catch(cause){validation=cause instanceof Error?cause.message:'Check your sheet settings.';}
  const preview=sheet?.pages[page];
  function change(){setPage(0);setError('');}
  async function download(){
    if(!sheet||busy)return;
    setBusy(true);
    setError('');
    try{
      const data=await exportOmrPdf(sheet);
      const blob=new Blob([new Uint8Array(data)],{type:'application/pdf'});
      const filename='pdf-studio-omr-practice-sheet.pdf';
      if(await nativeSaveToDownloads(blob,filename))return;
      const url=URL.createObjectURL(blob);
      const link=Object.assign(document.createElement('a'),{href:url,download:filename});
      link.click();
      setTimeout(()=>URL.revokeObjectURL(url),60_000);
    }catch{setError('Could not create a PDF. Please try again.');}
    finally{setBusy(false);}
  }
  return <div className="omr-workspace">
    <section className="omr-card" aria-labelledby="omr-controls">
      <h2 id="omr-controls">1. Set up the answer sheet</h2>
      <label>Sheet title<input maxLength={52} value={title} placeholder="Practice Answer Sheet"
        aria-describedby="omr-title-tip" onChange={event=>{setTitle(event.target.value);change();}}/></label>
      <p id="omr-title-tip">Optional. English letters, numbers and standard punctuation.</p>
      <div className="omr-options">
        <label>Questions<input type="number" min={1} max={200} step={1} value={questions}
          onChange={event=>{setQuestions(event.target.value);change();}}/></label>
        <label>Choices per question<select value={choices} onChange={event=>{setChoices(Number(event.target.value));change();}}>
          {[2,3,4,5,6].map(number=><option key={number} value={number}>{number} (A–{'ABCDEF'[number-1]})</option>)}
        </select></label>
        <label>Paper size<select value={paper} onChange={event=>{setPaper(event.target.value as typeof paper);change();}}>
          {Object.entries(OMR_PAPERS).map(([key,value])=><option key={key} value={key}>{value.name}</option>)}
        </select></label>
      </div>
      <button type="button" disabled={!ready||busy} onClick={()=>{
        setPaper(OMR_SAMPLE.paper);setQuestions(String(OMR_SAMPLE.questions));setChoices(OMR_SAMPLE.choices);setTitle(OMR_SAMPLE.title);change();
      }}>Try 75-question sample</button>
      {validation&&<p role="alert">{validation}</p>}
    </section>
    <section className="omr-card" aria-labelledby="omr-result">
      <h2 id="omr-result">2. Preview and download</h2>
      {error&&<p role="alert">{error}</p>}
      {sheet&&preview?<><p aria-live="polite">Questions {preview.first} to {preview.last} · {sheet.paper.name} · Page {page+1} of {sheet.pages.length}</p>
        <div className="omr-actions">
          <button type="button" className="omr-primary" disabled={!ready||busy} onClick={()=>void download()}>{busy?'Creating PDF…':'Download PDF'}</button>
          {sheet.pages.length>1&&<>
            <button type="button" disabled={!page} onClick={()=>setPage(value=>value-1)}>Previous page</button>
            <button type="button" disabled={page+1===sheet.pages.length} onClick={()=>setPage(value=>value+1)}>Next page</button>
          </>}
        </div>
        <svg role="img" aria-label={'Answer sheet preview, questions '+preview.first+' to '+preview.last}
          className="omr-paper" viewBox={`0 0 ${sheet.paper.width} ${sheet.paper.height}`}>
          <rect width={sheet.paper.width} height={sheet.paper.height} fill="white"/>
          {preview.commands.map((command,index)=>{
            if(command.kind==='text')return <text key={index} x={command.x} y={command.y} fontSize={command.size}
              fontWeight={command.bold?700:400} fill="#000" fontFamily="Helvetica,Arial,sans-serif">{command.text}</text>;
            if(command.kind==='line')return <line key={index} x1={command.x} y1={command.y} x2={command.ex} y2={command.ey} stroke="#000" strokeWidth={.65}/>;
            return <circle key={index} cx={command.x} cy={command.y} r={command.r} fill="none" stroke="#000" strokeWidth={.85}/>;
          })}
        </svg>
        <p>Print at <strong>Actual size</strong> or <strong>100%</strong> on matching paper. For manual marking and practice only; not verified for optical scanners or official exams.</p></>:<p>Correct the settings to see the printable preview.</p>}
    </section>
  </div>;
}
