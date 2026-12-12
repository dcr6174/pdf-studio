'use client';
import {StudioGlyph} from '@/components/studio-glyph';
import {useEffect,useRef,useState} from 'react';
import {creditWeightedGpa,sampleGrades,samplePassage,sampleVolunteers,typingPassage,typingScore,uniformIndex,volunteerNames,type EducationB24Slug} from '@/lib/education-b24';
import './education-b24.css';

function textDownload(name:string,text:string){
 const url=URL.createObjectURL(new Blob([text+'\n'],{type:'text/plain;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download='pdf-studio-'+name+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function message(error:unknown){return error instanceof Error?error.message:'Something went wrong. Try again.';}

function Typing(){
 const [passage,setPassage]=useState(samplePassage),[response,setResponse]=useState(''),[duration,setDuration]=useState(60),[at,setAt]=useState<number|null>(null),[elapsed,setElapsed]=useState(0),[done,setDone]=useState(false),[error,setError]=useState('');
 const field=useRef<HTMLTextAreaElement>(null),limit=duration*1000;
 useEffect(()=>{
  if(at===null)return;
  const timer=window.setInterval(()=>{const now=Math.min(limit,performance.now()-at);setElapsed(now);if(now>=limit){setAt(null);setDone(true);}},150);
  return ()=>window.clearInterval(timer);
 },[at,limit]);
 function reset(){setAt(null);setElapsed(0);setResponse('');setDone(false);setError('');}
 function start(){try{setPassage(typingPassage(passage));setResponse('');setDone(false);setElapsed(0);setError('');setAt(performance.now());field.current?.focus();}catch(e){setError(message(e));}}
 function stop(){if(at===null)return;setElapsed(Math.min(limit,performance.now()-at));setDone(true);setAt(null);}
 const score=passage.trim()?typingScore(passage,response,elapsed):typingScore(samplePassage,'',0);
 return <>
 <label>Practice passage<textarea aria-label="Practice passage" value={passage} maxLength={5000} disabled={at!==null} onChange={e=>{reset();setPassage(e.target.value);}} rows={4}/></label>
 <label>Time limit<select aria-label="Time limit" value={duration} disabled={at!==null} onChange={e=>{reset();setDuration(Number(e.target.value));}}>{[15,30,60,120].map(t=><option key={t} value={t}>{t} seconds</option>)}</select></label>
 <div className="edu24-actions">
 <button type="button" disabled={at!==null} onClick={start}>Start test</button>
 <button type="button" disabled={at===null} onClick={stop}>Finish early</button>
 <button type="button" onClick={reset}>Reset attempt</button>
 </div>
 <label>Type the passage<textarea aria-label="Type the passage" ref={field} value={response} readOnly={at===null} maxLength={5500} autoCapitalize="off" autoCorrect="off" spellCheck={false} onPaste={e=>e.preventDefault()} onDrop={e=>e.preventDefault()} onChange={e=>{if(at!==null){if(performance.now()-at>=limit)stop();else setResponse(e.target.value);}}} rows={4} placeholder="Start the timer, then type here"/></label>
 {error&&<p role="alert">{error}</p>}
 <article className="edu24-result">
 <p role="status">{done?'Test complete.':at===null?'Ready to start.':'Test running.'} <span aria-hidden="true">{Math.ceil((limit-elapsed)/1000)} s left</span></p>
 <dl>
 <div><dt>Net WPM</dt><dd>{score.netWpm}</dd></div><div><dt>Raw WPM</dt><dd>{score.rawWpm}</dd></div>
 <div><dt>Accuracy</dt><dd>{score.accuracy}%</dd></div><div><dt>Correct</dt><dd>{score.correct} / {score.typed}</dd></div>
 </dl>
 <p>Each five characters equal one word for scoring. Accuracy compares the current text position by position, so corrected mistakes no longer count.</p>
 {done&&<button type="button" onClick={()=>textDownload('typing-result',JSON.stringify(score,null,2))}>Download score</button>}
 </article>
 </>;
}

function Volunteers(){
 const [names,setNames]=useState(''),[history,setHistory]=useState<string[]>([]),[noRepeat,setNoRepeat]=useState(true),[error,setError]=useState('');
 function clear(){setHistory([]);setError('');}
 function pick(){
  try{
   const count=volunteerNames(names);
   const eligible=noRepeat?count.filter(name=>!history.includes(name)):count;
   if(!eligible.length)throw Error('Everyone has had a turn. Reset picks to start over.');
   if(history.length>=100)throw Error('Reset picks before making more than 100 selections.');
   setHistory([...history,eligible[uniformIndex(eligible.length)]]);setError('');
  }catch(e){setError(message(e));}
 }
 return <>
 <label>Names, one per line<textarea aria-label="Names, one per line" value={names} rows={6} maxLength={7500} onChange={e=>{setNames(e.target.value);clear();}} placeholder={'Asha\nMina\nNoor'}/></label>
 <label className="edu24-check"><input type="checkbox" checked={noRepeat} onChange={e=>{setNoRepeat(e.target.checked);clear();}}/> Give everyone one turn before repeating</label>
 <div className="edu24-actions"><button type="button" onClick={pick}>Pick a name</button><button type="button" onClick={()=>{setNames(sampleVolunteers);clear();}}>Try sample</button><button type="button" onClick={clear}>Reset picks</button></div>
 {error&&<p role="alert">{error}</p>}
 <article className="edu24-result">
 <p role="status">{history.length?'Picked: '+history[history.length-1]:'No one picked yet.'}</p>
 {history.length>0&&<><details><summary>Pick history ({history.length})</summary><ol>{history.map((name,i)=><li key={i}>{name}</li>)}</ol></details><button type="button" onClick={()=>textDownload('volunteer-order',history.join('\n'))}>Download pick order</button></>}
 <p>Names are equally likely. Duplicate spellings (ignoring case) count once. Nothing is saved when you leave the page.</p>
 </article>
 </>;
}

function Gpa(){
 const [rows,setRows]=useState([{credits:'',points:''}]),[limit,setLimit]=useState('10'),[error,setError]=useState(''),[result,setResult]=useState<ReturnType<typeof creditWeightedGpa>|null>(null);
 function clear(){setError('');setResult(null);}
 function update(i:number,k:'credits'|'points',value:string){setRows(rows.map((r,j)=>i===j?{...r,[k]:value}:r));clear();}
 function calculate(){try{setResult(creditWeightedGpa(rows,limit));setError('');}catch(e){setResult(null);setError(message(e));}}
 return <>
 <label>Scale maximum<input aria-label="Scale maximum" inputMode="decimal" value={limit} maxLength={8} onChange={e=>{setLimit(e.target.value);clear();}}/></label>
 <p>Enter the grade points your institution uses. Add one row per course or semester, using the same scale on all rows.</p>
 <ol className="edu24-grade-rows">{rows.map((row,i)=><li key={i} className="edu24-grade">
 <label>Credits {i+1}<input aria-label={'Credits '+(i+1)} inputMode="decimal" value={row.credits} maxLength={8} onChange={e=>update(i,'credits',e.target.value)}/></label>
 <label>Grade points {i+1}<input aria-label={'Grade points '+(i+1)} inputMode="decimal" value={row.points} maxLength={8} onChange={e=>update(i,'points',e.target.value)}/></label>
 <button type="button" aria-label={'Remove row '+(i+1)} disabled={rows.length<=1} onClick={()=>{setRows(rows.filter((_,j)=>i!==j));clear();}}>Remove</button>
 </li>)}</ol>
 <div className="edu24-actions"><button type="button" onClick={calculate}>Calculate GPA</button><button type="button" disabled={rows.length>=80} onClick={()=>{setRows([...rows,{credits:'',points:''}]);clear();}}>Add row</button><button type="button" onClick={()=>{setLimit('10');setRows(sampleGrades);clear();}}>Try sample</button><button type="button" onClick={()=>{setLimit('10');setRows([{credits:'',points:''}]);clear();}}>Clear</button></div>
 {error&&<p role="alert">{error}</p>}
 {result&&<article className="edu24-result">
 <p role="status">Weighted GPA: <strong>{result.gpa}</strong> / {result.scale}</p><p>{result.weightedPoints} credit points ÷ {result.credits} credits</p>
 <button type="button" onClick={()=>textDownload('weighted-gpa',JSON.stringify(result,null,2))}>Download calculation</button>
 </article>}
 <p>Planning estimate only. This does not convert GPAs to percentages or apply rules for your college.</p>
 </>;
}

export function EducationB24Workspace({slug,title,description}:{slug:EducationB24Slug;title:string;description:string}){
 const [ready,setReady]=useState(false);
 useEffect(()=>{const frame=requestAnimationFrame(()=>setReady(true));return ()=>cancelAnimationFrame(frame);},[]);
 return <section className="edu24 everyday-workspace">
 <header><h1><StudioGlyph id={slug} size={36}/>{title}</h1><p>{description}</p><small>Everything stays in this browser.</small></header>
 <fieldset disabled={!ready} aria-label={title}>{slug==='typing-speed-test'?<Typing/>:slug==='random-name-picker'?<Volunteers/>:<Gpa/>}</fieldset>
 </section>;
}
