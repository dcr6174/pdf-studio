'use client';
import {useState,useSyncExternalStore} from 'react';
import {nativeSaveToDownloads} from '@/lib/app-bridge';
import {buildClassroom,classroomDefaults,exportClassroom,type ClassroomKind,type SheetOptions} from '@/lib/classroom-sheets';

const subscribe=()=>()=>{};
export function ClassroomWorkspace({kind}:{kind:ClassroomKind}){
  const ready=useSyncExternalStore(subscribe,()=>true,()=>false);
  const [options,setOptions]=useState(()=>classroomDefaults(kind));
  const [position,setPosition]=useState(0);
  const [role,setRole]=useState<'primary'|'key'>('primary');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  let sheet:ReturnType<typeof buildClassroom>|null=null, invalid='';
  try{sheet=buildClassroom(kind,options);}
  catch(cause){invalid=cause instanceof Error?cause.message:'Check the settings.';}
  const preview=sheet?.[role][position];
  const secondary=kind==='dictation'?'Reader script':'Answer key';
  const primary=kind==='dictation'?'Student sheet':kind==='rubric'?'Rubric':'Practice sheet';
  function set(key:keyof SheetOptions,value:string){setOptions(old=>({...old,[key]:value}));setPosition(0);setError('');}
  async function download(target:typeof role){
    if(!sheet||busy)return;
    setBusy(true);setError('');
    try{
      const bytes=await exportClassroom(sheet,target);
      const file=new Blob([new Uint8Array(bytes)],{type:'application/pdf'});
      const filename='pdf-studio-'+kind+'-'+(target==='primary'?(kind==='rubric'?'rubric':'worksheet'):(kind==='dictation'?'reader':'answer-key'))+'.pdf';
      if(await nativeSaveToDownloads(file,filename))return;
      const url=URL.createObjectURL(file);
      Object.assign(document.createElement('a'),{href:url,download:filename}).click();
      setTimeout(()=>URL.revokeObjectURL(url),60_000);
    }catch{setError('Could not create this PDF. Shorten the input and try again.');}
    finally{setBusy(false);}
  }
  return <div className="omr-workspace">
    <section className="omr-card" aria-labelledby="classroom-setup">
      <h2 id="classroom-setup">1. Set up your sheet</h2>
      <label>Title <input maxLength={38} value={options.title} onChange={e=>set('title',e.target.value)} placeholder="Optional title"/></label>
      <div className="omr-options">
        <label>Paper size<select value={options.paper} onChange={e=>set('paper',e.target.value)}><option value="a4">A4</option><option value="letter">US Letter</option></select></label>
        {kind==='arithmetic'&&<>
          <label>Operation<select value={options.operation} onChange={e=>set('operation',e.target.value)}>
            {['Addition','Subtraction','Multiplication','Division','Mixed'].map(op=><option key={op} value={op.toLowerCase()}>{op}</option>)}
          </select></label>
          <label>Difficulty<select value={options.level} onChange={e=>set('level',e.target.value)}>
            <option value="starter">Starter</option><option value="practice">Practice</option><option value="challenge">Challenge</option>
          </select></label>
          <label>Questions<input type="number" min={1} max={120} step={1} value={options.count} onChange={e=>set('count',e.target.value)}/></label>
          <label>Set number<input type="number" min={0} max={4294967295} step={1} value={options.seed} onChange={e=>set('seed',e.target.value)} aria-describedby="classroom-seed"/></label>
        </>}
      </div>
      {kind==='arithmetic'?<>
        <p id="classroom-seed">Keep the same set number and settings for the same questions. Change it for another set. Division is exact; questions may repeat.</p>
        <p>Starter uses one-digit values, Practice uses two-digit values and Challenge uses three-digit values for the leading operand or division answer. Starter addition stays within 9.</p>
      </>:<>
        <label>{kind==='rubric'?'Rubric criteria':'Words and clues'}<textarea rows={7} maxLength={8192} value={options.content} onChange={e=>set('content',e.target.value)} aria-describedby="classroom-format"/></label>
        <p id="classroom-format">{kind==='rubric'?'One criterion per line: criterion | maximum points | evidence to look for. Up to 30 criteria.':'One word or phrase per line. Add | and an optional clue sentence. Up to 72 items.'}</p>
      </>}
      <button type="button" disabled={!ready||busy} onClick={()=>{setOptions(classroomDefaults(kind));setRole('primary');setPosition(0);setError('');}}>Try sample</button>
      {invalid&&<p role="alert">{invalid}</p>}
    </section>
    <section className="omr-card" aria-labelledby="classroom-result">
      <h2 id="classroom-result">2. Preview and download</h2>
      {error&&<p role="alert">{error}</p>}
      {sheet&&preview?<>
        {sheet.key.length>0&&<label className="classroom-preview-picker">Preview<select value={role} onChange={e=>{setRole(e.target.value==='key'?'key':'primary');setPosition(0);}}>
          <option value="primary">{primary}</option><option value="key">{secondary}</option></select></label>}
        <p role="status">{preview.label} · {sheet.paper.name} · Page {position+1} of {sheet[role].length}</p>
        <div className="omr-actions">
          <button type="button" className="omr-primary" onClick={()=>void download('primary')} disabled={!ready||busy}>Download {primary.toLowerCase()} PDF</button>
          {sheet.key.length>0&&<button type="button" onClick={()=>void download('key')} disabled={!ready||busy}>Download {secondary.toLowerCase()} PDF</button>}
          {sheet[role].length>1&&<>
            <button type="button" disabled={!position} onClick={()=>setPosition(i=>i-1)}>Previous page</button>
            <button type="button" disabled={position+1===sheet[role].length} onClick={()=>setPosition(i=>i+1)}>Next page</button>
          </>}
        </div>
        <svg role="img" aria-label={preview.label+' page preview'} className="omr-paper" viewBox={'0 0 '+sheet.paper.width+' '+sheet.paper.height}>
          <rect width={sheet.paper.width} height={sheet.paper.height} fill="white"/>
          {preview.rules.map((r,i)=><line key={'r'+i} x1={r.x} x2={r.end} y1={r.y} y2={r.y} stroke="#535d70" strokeWidth=".65"/>)}
          {preview.lines.map((l,i)=><svg key={i} x={l.x} y={l.y-l.size} width={sheet.paper.width-l.x-40} height={l.size+5}>
            <text x={0} y={l.size} fontFamily="Helvetica,Arial,sans-serif" fontWeight={l.bold?700:400} fontSize={l.size} fill="#0d121c">{l.text}</text>
          </svg>)}
        </svg>
        <p>For printing, select the matching paper size and <strong>Actual size</strong>. Your input and PDFs stay on this device.</p>
      </>:<p>Correct the settings to preview your sheet.</p>}
    </section>
  </div>;
}
