'use client';

import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,FileUp,Pause,Play,ShieldCheck,Square,Volume2} from 'lucide-react';
import {buildQueue,parsePages,preferredVoice,type SpokenPage} from '@/lib/pdf-audio';
import Link from './browser-link';
import './pdf-audio.css';

type Speech = {page: number; text: string};

export function PdfAudio(){
  const [file,setFile]=useState<File>();
  const [pages,setPages]=useState<Speech[]>([]);
  const [range,setRange]=useState('');
  const [voice,setVoice]=useState('');
  const [voices,setVoices]=useState<SpeechSynthesisVoice[]>([]);
  const [queue,setQueue]=useState<SpokenPage[]>([]);
  const [index,setIndex]=useState(0);
  const [playing,setPlaying]=useState(false);
  const [busy,setBusy]=useState(false);
  const [status,setStatus]=useState('');
  const [error,setError]=useState('');
  const picker=useRef<HTMLInputElement>(null);
  const supported=typeof window!=='undefined'&&'speechSynthesis' in window;

  useEffect(()=>{
    if(!supported)return;
    const load=()=>{const list=window.speechSynthesis.getVoices();if(list.length){setVoices(list);setVoice(current=>current||(preferredVoice(list,document.documentElement.lang||'')?.name??list[0].name));}};
    load();
    window.speechSynthesis.addEventListener('voiceschanged',load);
    return()=>{
      window.speechSynthesis.removeEventListener('voiceschanged',load);
      window.speechSynthesis.cancel();
    };
  },[supported]);

  async function read(file: File){
    setBusy(true);setError('');setStatus('Reading the text…');setPages([]);setQueue([]);
    try{
      const {renderer}=await import('@/lib/pdf-engine');
      const doc=await renderer(new Uint8Array(await file.arrayBuffer()));
      try{
        const found: Speech[]=[];
        for(let number=1;number<=doc.numPages;number+=1){
          const page=await doc.getPage(number);
          const content=await page.getTextContent();
          const text=content.items.map((item)=>('str' in item?item.str:'')).join(' ').replace(/\s+/g,' ').trim();
          found.push({page:number,text});
          page.cleanup();
        }
        setPages(found);
        const words=found.reduce((total,entry)=>total+entry.text.split(' ').filter(Boolean).length,0);
        setStatus(words?found.length+' pages, '+words.toLocaleString()+' words ready to read.':'No selectable text found.');
      }finally{
        await doc.destroy();
      }
    }catch(e){
      setStatus('');
      setError(e instanceof Error?e.message:'Could not read this PDF. Try another file.');
    }finally{
      setBusy(false);
    }
  }

  function open(next?:File){
    if(!next)return;
    if(!/\.pdf$/i.test(next.name)&&next.type!=='application/pdf'){setError('Choose a PDF.');return;}
    setFile(next);setRange('');
    void read(next);
  }

  function prepare(){
    if(!pages.length)return;
    window.speechSynthesis?.cancel();
    setPlaying(false);
    try{
      const chosen=new Set(parsePages(range,pages.length));
      const picked=pages.filter((entry)=>chosen.has(entry.page));
      const next=buildQueue(picked);
      if(!next.length){setError('Those pages have no selectable text. A scan needs OCR first.');setQueue([]);return;}
      setQueue(next);setIndex(0);setError('');
      setStatus(next.reduce((total,page)=>total+page.utterances.length,0)+' passages queued.');
    }catch(e){
      setError(e instanceof Error?e.message:'Check the page numbers.');
    }
  }

  function speak(at: number){
    if(!supported||!queue.length)return;
    if(at>=queue.length){
      setPlaying(false);setIndex(0);setStatus('Finished.');return;
    }
    setIndex(at);
    const page=queue[at];
    const text=page.utterances.join(' ');
    const utterance=new SpeechSynthesisUtterance(text);
    const chosen=voices.find((entry)=>entry.name===voice);
    if(chosen)utterance.voice=chosen;
    utterance.onend=()=>{ if(window.speechSynthesis.speaking||at+1<queue.length)speak(at+1); };
    utterance.onerror=()=>{setPlaying(false);setError('The device stopped reading. Try again, or pick another voice.');};
    window.speechSynthesis.speak(utterance);
    setPlaying(true);
    setStatus('Reading page '+page.page+'.');
  }

  function play(){
    if(!queue.length){prepare();return;}
    if(window.speechSynthesis.paused){window.speechSynthesis.resume();setPlaying(true);return;}
    speak(index);
  }
  function pause(){
    if(!supported)return;
    window.speechSynthesis.pause();
    setPlaying(false);
    setStatus('Paused.');
  }
  function stop(){
    if(!supported)return;
    window.speechSynthesis.cancel();
    setPlaying(false);setIndex(0);setStatus('Stopped.');
  }

  const noVoices=supported&&voices.length===0;

  return <main className="pa-main">
    <nav><Link href="/tools"><ArrowLeft size={16}/> PDF tools</Link></nav>
    <input hidden type="file" aria-label="Choose a PDF" ref={picker} accept=".pdf,application/pdf" disabled={busy}
      onChange={(e)=>{open(e.target.files?.[0]);e.target.value='';}}/>
    {!file?<section className="pa-drop">
      <div className="pa-art" aria-hidden="true"><Volume2 size={44}/></div>
      <h2>Drop a PDF to hear it read aloud</h2>
      <p>Choose the pages, pick a voice your device offers, and listen. Nothing is uploaded and no audio file is made.</p>
      <button className="pa-cta" disabled={busy} onClick={()=>picker.current?.click()}><FileUp size={20}/>Choose PDF</button>
    </section>:<div className="pa-workspace">
      <section className="pa-card">
        <div className="pa-file"><strong title={file.name}>{file.name}</strong>
          <button disabled={busy} onClick={()=>{stop();setFile(undefined);setPages([]);setQueue([]);setStatus('');setError('');}}>Change PDF</button></div>
        <label className="pa-field"><span>Pages</span>
          <input value={range} onChange={(e)=>setRange(e.target.value)} placeholder={'All '+(pages.length||'')+' pages, or 1-3, 5'} disabled={busy}/>
        </label>
        <label className="pa-field"><span>Voice</span>
          <select value={voice} onChange={(e)=>setVoice(e.target.value)} disabled={!voices.length}>
            {voices.length?voices.map((entry)=><option key={entry.name} value={entry.name}>{entry.name} ({entry.lang})</option>):<option value="">No voices on this device</option>}
          </select>
        </label>
        <div className="pa-controls">
          {!playing?<button className="pa-cta" onClick={play} disabled={!pages.length||busy||noVoices}><Play size={18}/>Play</button>
            :<button className="pa-cta" onClick={pause}><Pause size={18}/>Pause</button>}
          <button className="pa-plain" onClick={stop} disabled={!playing&&!index}><Square size={16}/>Stop</button>
        </div>
        {noVoices&&<p className="pa-warn" role="status">This browser offers no voices, so nothing can be read aloud here. On a phone, install a text-to-speech voice in the system settings and reopen this page.</p>}
      </section>
      <aside className="pa-note">
        <h2>What to expect</h2>
        <ul>
          <li>The voice is your device&rsquo;s, not ours: quality and accent vary by phone, browser and installed voices.</li>
          <li>A scan has no text to read. Run OCR first, then open the searchable copy here.</li>
          <li>There is no audio file to download; the device speaks the text while the tab is open.</li>
          <li>Nothing is uploaded, and no account is needed.</li>
        </ul>
      </aside>
    </div>}
    <div className="pa-status" role="status">{status}</div>
    {error&&<p className="pa-error" role="alert">{error}</p>}
    <footer><p><ShieldCheck size={19}/> Text read on this device. The file never leaves it.</p></footer>
  </main>;
}
