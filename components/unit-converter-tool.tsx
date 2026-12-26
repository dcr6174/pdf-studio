'use client';

import {useState} from 'react';
import {ArrowLeft,ArrowRightLeft,Copy,ShieldCheck} from 'lucide-react';
import {CATEGORIES,convert,formatAmount,parseAmount} from '@/lib/unit-converter';
import Link from './browser-link';
import './unit-converter-tool.css';

export function UnitConverterTool(){
  const [categoryId,setCategoryId]=useState(CATEGORIES[0].id);
  const category=CATEGORIES.find((entry)=>entry.id===categoryId)??CATEGORIES[0];
  const [amount,setAmount]=useState('1');
  const [fromId,setFromId]=useState(category.defaultFrom);
  const [toId,setToId]=useState(category.defaultTo);
  const [copied,setCopied]=useState(false);
  const [error,setError]=useState('');

  const from=category.units.find((unit)=>unit.id===fromId)??category.units[0];
  const to=category.units.find((unit)=>unit.id===toId)??category.units[1]??category.units[0];
  let result='';
  try{
    result=formatAmount(convert(parseAmount(amount),from,to));
  }catch{
    result='';
  }
  const problem=(()=>{try{parseAmount(amount);return '';}catch(e){return e instanceof Error?e.message:'That is not a number.';}})();

  function pickCategory(id: string){
    const next=CATEGORIES.find((entry)=>entry.id===id)??CATEGORIES[0];
    setCategoryId(next.id);
    setFromId(next.defaultFrom);
    setToId(next.defaultTo);
    setError('');setCopied(false);
  }

  function swap(){
    setFromId(to.id);setToId(from.id);setCopied(false);
  }

  async function copy(){
    if(!result)return;
    try{await navigator.clipboard.writeText(result);setCopied(true);}catch{setError('This browser refused the clipboard. Select the number and copy it by hand.');}
  }

  return <main className="uc-main">
    <nav><Link href="/tools"><ArrowLeft size={16}/> PDF tools</Link></nav>
    <section className="uc-card">
      <fieldset className="uc-modes"><legend>What are you converting?</legend>
        {CATEGORIES.map((entry)=><button key={entry.id} type="button" aria-pressed={categoryId===entry.id} onClick={()=>pickCategory(entry.id)}>{entry.name}</button>)}
      </fieldset>
      <div className="uc-grid">
        <label className="uc-field"><span>Amount</span>
          <input value={amount} onChange={(e)=>{setAmount(e.target.value);setCopied(false);setError('');}} inputMode="decimal" aria-label="Amount"/>
        </label>
        <label className="uc-field"><span>From</span>
          <select value={from.id} onChange={(e)=>{setFromId(e.target.value);setCopied(false);}} aria-label="Convert from">
            {category.units.map((unit)=><option key={unit.id} value={unit.id}>{unit.name}</option>)}
          </select>
        </label>
        <button type="button" className="uc-swap" onClick={swap} aria-label="Swap the two units"><ArrowRightLeft size={18}/></button>
        <label className="uc-field"><span>To</span>
          <select value={to.id} onChange={(e)=>{setToId(e.target.value);setCopied(false);}} aria-label="Convert to">
            {category.units.map((unit)=><option key={unit.id} value={unit.id}>{unit.name}</option>)}
          </select>
        </label>
      </div>
      {problem?<p className="uc-error" role="alert">{problem}</p>
        :<p className="uc-result" aria-live="polite"><strong>{result}</strong> <span>{to.name.toLowerCase()}</span>
          <button type="button" onClick={()=>void copy()} aria-label="Copy the result"><Copy size={15}/>{copied?'Copied':'Copy'}</button>
        </p>}
      {error&&<p className="uc-error" role="alert">{error}</p>}
    </section>
    <aside className="uc-note">
      <h2>What to expect</h2>
      <ul>
        <li>Definitions are the exact ones: an inch is 2.54 centimetres, a mile 1609.344 metres, a pound 0.45359237 kilograms.</li>
        <li>Temperature converts properly rather than by a factor, so 0 Celsius is 32 Fahrenheit and 273.15 Kelvin.</li>
        <li>Data uses the 1024 reading of a kilobyte, which is what a file manager shows. Bits are offered separately.</li>
        <li>Everything is calculated in this tab. Nothing is sent anywhere.</li>
      </ul>
    </aside>
    <footer><p><ShieldCheck size={19}/> Converted on this device. Nothing is uploaded.</p></footer>
  </main>;
}
