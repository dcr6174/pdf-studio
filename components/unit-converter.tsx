'use client';
import './everyday-tools.css';

import {BatchConverter} from './batch-converter';
import {useRef,useState} from 'react';
import {ArrowLeft,ArrowLeftRight,Check,Clipboard,Download,FlaskConical,RotateCcw} from 'lucide-react';
import Link from './browser-link';
import {StudioGlyph} from './studio-glyph';
import {getEverydayTool,type Utility} from '@/lib/everyday-tools';
import {downloadLocal} from '@/lib/download-local';

function calculate(tool:Utility,input:string){
  if(!input.trim())return {answer:'',error:''};
  try{
    if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(input.trim()))
      throw Error('Enter one number. Use a dot for decimals.');
    const answer=tool.run(input.trim());
    if(typeof answer!=='string')throw Error('This conversion is unavailable.');
    return {answer,error:''};
  }catch(e){
    return {answer:'',error:e instanceof Error?e.message:'Check the value.'};
  }
}

export function UnitConverter({slug}:{slug:string}){
  const [batch,setBatch]=useState(false),[list,setList]=useState('');
  const [reverse,setReverse]=useState(false);
  const [source,setSource]=useState('');
  const [notice,setNotice]=useState('');
  const [prior,setPrior]=useState<string|null>(null);
  const input=useRef<HTMLInputElement>(null),output=useRef<HTMLInputElement>(null);
  const original=getEverydayTool(slug)!;
  const other=getEverydayTool(slug.split('-to-').reverse().join('-to-'))!;
  const [from,to]=reverse?[other,original]:[original,other];
  const calculated=calculate(from,source);
  const answer=prior??calculated.answer;
  const error=prior===null?calculated.error:'';
  const change=(value:string)=>{setSource(value);setPrior(null);setNotice('');};
  function swap(){
    // Preserve the exact input on a round trip, even if display precision is limited.
    setSource(prior??(answer||source));
    setPrior(prior===null&&answer?source.trim():null);
    setReverse(!reverse);
    setNotice('');
    input.current?.focus();
  }
  async function copy(){
    try { await navigator.clipboard.writeText(answer);setNotice('Result copied.'); }
    catch { output.current?.select();setNotice('Result selected. Use your device to copy it.'); }
  }
  async function download(){
    try{
      setNotice(await downloadLocal(new Blob([answer],{type:'text/plain;charset=utf-8'}),'pdf-studio-'+from.slug+'.txt'));
    }catch{setNotice('Download failed. Try again or copy your result.');}
  }
  return <section className="unit-workspace" aria-labelledby="unit-heading">
    <Link className="everyday-back" href="/utilities"><ArrowLeft size={17}/> All utilities</Link>
    <header className="unit-heading">
      <StudioGlyph id={slug} size={46}/>
      <div><p>{original.category}</p><h1 id="unit-heading">{from.title}</h1></div>
    </header>
    <div className="unit-modes" role="group" aria-label="Conversion mode">
      <button type="button" aria-pressed={!batch} onClick={()=>setBatch(false)}>Single value</button>
      <button type="button" aria-pressed={batch} onClick={()=>setBatch(true)}>Convert a list</button>
      {batch&&<button type="button" onClick={swap} aria-label="Swap units"><ArrowLeftRight size={17}/></button>}
    </div>
    {batch?<BatchConverter key={from.slug} from={from} to={to} convert={calculate} value={list} onChange={setList}/>:<>
    <div className="unit-pair">
      <section className="unit-pane">
        <label htmlFor="unit-source">{from.label}</label>
        <input id="unit-source" ref={input} inputMode="decimal" maxLength={48} autoComplete="off"
          placeholder={from.sample} value={source} aria-invalid={!!error}
          aria-describedby="unit-help" onChange={e=>change(e.target.value)}/>
        <p id="unit-help" role="status">{error||'Updates as you type.'}</p>
        <div className="unit-actions">
          <button className="unit-sample" type="button" onClick={()=>change(from.sample)}><FlaskConical size={16}/>Try sample</button>
          <button type="button" disabled={!source} onClick={()=>{change('');input.current?.focus();}}><RotateCcw size={16}/>Clear</button>
        </div>
      </section>
      <button className="unit-swap" type="button" onClick={swap} title="Swap units" aria-label="Swap units">
        <ArrowLeftRight size={21}/>
      </button>
      <section className="unit-pane unit-result" data-ready={!!answer}>
        <label htmlFor="everyday-output">{to.label}</label>
        <input className="unit-answer" ref={output} id="everyday-output" readOnly value={answer} placeholder="—"/>
        <p role="status">{notice||(answer?source+' '+from.label+' = '+answer+' '+to.label:'Your result will appear here.')}</p>
        <div className="unit-actions">
          <button type="button" disabled={!answer} onClick={copy}>{notice==='Result copied.'?<Check size={16}/>:<Clipboard size={16}/>}Copy result</button>
          <button type="button" disabled={!answer} onClick={download}><Download size={16}/>Download text</button>
        </div>
      </section>
    </div>
    <div className="unit-reference" role="group" aria-label="Quick conversions">
     {['1','5','10','50','100'].map(n=>{const v=calculate(from,n);return v.answer?<button type="button" key={n} onClick={()=>change(n)}>
       <span>{n} {from.label}</span><strong>{v.answer} {to.label}</strong>
     </button>:null;})}
    </div>
    </>}
  </section>;
}
