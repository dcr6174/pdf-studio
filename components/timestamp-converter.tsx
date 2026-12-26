'use client';

import {useState} from 'react';
import {ArrowLeft,Copy,ShieldCheck} from 'lucide-react';
import {epochs,parseStamp,read,relative,type Reading} from '@/lib/timestamp-converter';
import Link from './browser-link';
import './timestamp-converter.css';

export function TimestampConverter(){
  const [input,setInput]=useState('');
  const [result,setResult]=useState<Reading>();
  const [error,setError]=useState('');
  const [copied,setCopied]=useState('');
  const [local,setLocal]=useState('');
  const [rel,setRel]=useState('');

  function convert(value: string){
    setInput(value);
    setCopied('');
    if(!value.trim()){setResult(undefined);setError('');return;}
    try{
      const ms=parseStamp(value);
      const next=read(ms);
      setResult(next);
      setLocal(new Intl.DateTimeFormat('en-GB',{year:'numeric',month:'short',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false,timeZoneName:'short'}).format(new Date(ms)));
      setRel(relative(ms,Date.now()));
      setError('');
    }catch(e){
      setResult(undefined);
      setError(e instanceof Error?e.message:'That is not a timestamp or a date.');
    }
  }

  async function copy(label: string, value: string){
    try{await navigator.clipboard.writeText(value);setCopied(label);}catch{setCopied('');}
  }

  const rows=result?[
    ['Your time zone',local],
    ['UTC',result.utc],
    ['India (IST)',result.ist],
    ['ISO 8601',result.iso],
    ['Seconds',String(epochs(result.epochMs).seconds)],
    ['Milliseconds',String(epochs(result.epochMs).milliseconds)],
    ['Relative',rel]
  ]:[];

  return <main className="ts-main">
    <nav><Link href="/tools"><ArrowLeft size={16}/> PDF tools</Link></nav>
    <section className="ts-card">
      <label className="ts-field"><span>Timestamp or date</span>
        <input value={input} placeholder="1700000000, or 2026-12-26 10:30, or 26 Dec 2026"
          onChange={(e)=>convert(e.target.value)} aria-label="Timestamp or date" inputMode="text"/>
      </label>
      <div className="ts-actions">
        <button className="ts-cta" onClick={()=>convert(String(Math.floor(Date.now()/1000)))}>Use now</button>
        <button onClick={()=>{setInput('');setResult(undefined);setError('');setCopied('');}} disabled={!input}>Clear</button>
      </div>
      {error&&<p className="ts-error" role="alert">{error}</p>}
      {result&&<dl className="ts-rows">
        {rows.map(([label,value])=><div className="ts-row" key={label}>
          <dt>{label}</dt>
          <dd><span>{value}</span>
            <button type="button" aria-label={'Copy '+label} onClick={()=>void copy(label,value)}><Copy size={15}/>{copied===label?'Copied':'Copy'}</button>
          </dd>
        </div>)}
      </dl>}
    </section>
    <aside className="ts-note">
      <h2>What to expect</h2>
      <ul>
        <li>Ten digits or fewer is read as seconds, more as milliseconds, because that is how logs and APIs paste them.</li>
        <li>UTC and India time are shown for every value. Your own zone is added by this device, so it follows your phone or computer settings.</li>
        <li>A date without a zone is read in your own zone, which is why a bare date can differ by a day from someone else.</li>
        <li>Nothing is sent anywhere: the conversion happens in this tab.</li>
      </ul>
    </aside>
    <footer><p><ShieldCheck size={19}/> Converted on this device. Nothing is uploaded.</p></footer>
  </main>;
}
