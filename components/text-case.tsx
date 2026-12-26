'use client';

import {useState} from 'react';
import {ArrowLeft,Copy,ShieldCheck} from 'lucide-react';
import {convert,count,type CaseName} from '@/lib/text-case';
import Link from './browser-link';
import './text-case.css';

const MODES:[CaseName,string][]=[
  ['sentence','Sentence case'],['lower','lower case'],['upper','UPPER CASE'],['title','Title Case'],
  ['camel','camelCase'],['pascal','PascalCase'],['snake','snake_case'],['kebab','kebab-case']
];

export function TextCase(){
  const [text,setText]=useState('');
  const [mode,setMode]=useState<CaseName>('sentence');
  const [copied,setCopied]=useState(false);
  const output=convert(text,mode);
  const counts=count(text);

  async function copy(){
    if(!output)return;
    try{await navigator.clipboard.writeText(output);setCopied(true);}catch{setCopied(false);}
  }

  return <main className="tc-main">
    <nav><Link href="/tools"><ArrowLeft size={16}/> PDF tools</Link></nav>
    <section className="tc-card">
      <label className="tc-field"><span>Your text</span>
        <textarea value={text} rows={6} placeholder="Paste or type the text to change"
          onChange={(e)=>{setText(e.target.value);setCopied(false);}} aria-label="Your text"/>
      </label>
      <fieldset className="tc-modes"><legend>Change it to</legend>
        {MODES.map(([value,label])=><button key={value} type="button" aria-pressed={mode===value}
          onClick={()=>{setMode(value);setCopied(false);}}>{label}</button>)}
      </fieldset>
      <label className="tc-field"><span>Result</span>
        <textarea value={output} rows={6} readOnly aria-label="Result" className="tc-result"/>
      </label>
      <div className="tc-actions">
        <button className="tc-cta" onClick={()=>void copy()} disabled={!output}><Copy size={18}/>{copied?'Copied':'Copy result'}</button>
        <button onClick={()=>{setText('');setCopied(false);}} disabled={!text}>Clear</button>
        <p className="tc-count">{counts.words.toLocaleString()} words · {counts.characters.toLocaleString()} characters · {counts.charactersNoSpaces.toLocaleString()} without spaces · {counts.lines.toLocaleString()} {counts.lines===1?'line':'lines'}</p>
      </div>
    </section>
    <aside className="tc-note">
      <h2>What each case does</h2>
      <ul>
        <li>Sentence case capitalises the first word and lowers the rest, which suits a paragraph.</li>
        <li>Title Case capitalises every word, for a heading.</li>
        <li>camelCase, PascalCase, snake_case and kebab-case strip the punctuation between words and join them the way code and file names want.</li>
        <li>The words themselves are never changed, only their capitalisation and the joins, so nothing is lost or invented.</li>
      </ul>
    </aside>
    <footer><p><ShieldCheck size={19}/> Converted in this tab. The text never leaves it.</p></footer>
  </main>;
}
