'use client';

/* eslint-disable @next/next/no-img-element -- The preview is a browser-local blob, never a remote image. */

import {useRef,useState} from 'react';
import {ArrowLeft,Copy,Download,FileUp,Image as ImageIcon,ShieldCheck} from 'lucide-react';
import {assembleText,planCanvasSize,summarise,textFileName} from '@/lib/image-to-text';
import Link from './browser-link';
import './image-to-text.css';

const LANGUAGES: [string, string][] = [
  ['eng', 'English'],
  ['hin', 'Hindi'],
  ['tel', 'Telugu'],
  ['tam', 'Tamil'],
  ['kan', 'Kannada'],
  ['mal', 'Malayalam'],
  ['spa', 'Spanish'],
  ['fra', 'French']
];

async function imageToPdf(file: File){
  const bitmap=await createImageBitmap(file);
  const size=planCanvasSize(bitmap.width,bitmap.height,2400);
  const canvas=document.createElement('canvas');
  canvas.width=size.width;canvas.height=size.height;
  const context=canvas.getContext('2d');
  if(!context)throw new Error('This browser could not prepare a drawing surface for the picture.');
  context.fillStyle='#ffffff';
  context.fillRect(0,0,size.width,size.height);
  context.drawImage(bitmap,0,0,size.width,size.height);
  bitmap.close();
  const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob((value)=>value?resolve(value):reject(new Error('Could not prepare this picture. Try a JPEG or a PNG.')),'image/jpeg',0.95));
  const {PDFDocument}=await import('pdf-lib');
  const pdf=await PDFDocument.create();
  const embedded=await pdf.embedJpg(new Uint8Array(await blob.arrayBuffer()));
  const page=pdf.addPage([size.width/2,size.height/2]);
  page.drawImage(embedded,{x:0,y:0,width:size.width/2,height:size.height/2});
  return pdf.save();
}

export function ImageToText(){
  const [file,setFile]=useState<File>();
  const [preview,setPreview]=useState('');
  const [language,setLanguage]=useState('eng');
  const [text,setText]=useState('');
  const [busy,setBusy]=useState(false);
  const [status,setStatus]=useState('');
  const [error,setError]=useState('');
  const [copied,setCopied]=useState(false);
  const picker=useRef<HTMLInputElement>(null);
  const counts=summarise(text);

  function choose(next?:File){
    if(!next)return;
    if(!next.type.startsWith('image/')){setError('Choose a picture: a photo, a screenshot or a scan.');return;}
    if(preview)URL.revokeObjectURL(preview);
    setFile(next);setPreview(URL.createObjectURL(next));setText('');setError('');setStatus('');setCopied(false);
  }

  async function read(){
    if(!file||busy)return;
    setBusy(true);setError('');setText('');setCopied(false);setStatus('Preparing the picture…');
    try{
      const bytes=await imageToPdf(file);
      const {recognizePages}=await import('@/lib/ocr-document');
      const pages=await recognizePages(bytes,[0],{language,scale:2,skipText:false,progress:(message)=>setStatus(message)});
      const found=assembleText((pages[0]?.rows??[]).map((row)=>({text:row.text})));
      if(!found){
        setStatus('');
        setError('No readable text was found in this picture. More light, a straight-on angle and a sharper picture usually help.');
        return;
      }
      setText(found);
      const summary=summarise(found);
      setStatus(summary.words.toLocaleString()+' words on '+summary.lines.toLocaleString()+' lines. Check the words against the picture before you rely on them.');
    }catch(e){
      setStatus('');
      setError(e instanceof Error?e.message:'Could not read this picture. Try another one.');
    }finally{
      setBusy(false);
    }
  }

  async function copy(){
    if(!text)return;
    try{
      await navigator.clipboard.writeText(text);
      setCopied(true);setStatus('Text copied.');
    }catch{
      setError('This browser refused the clipboard. Select the text and copy it by hand.');
    }
  }

  function download(){
    if(!text||!file)return;
    const blob=new Blob([text],{type:'text/plain;charset=utf-8'});
    const url=URL.createObjectURL(blob);
    const anchor=document.createElement('a');
    anchor.href=url;anchor.download=textFileName(file.name);
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return <main className="it-main">
    <nav><Link href="/tools"><ArrowLeft size={16}/> PDF tools</Link></nav>
    <input hidden type="file" aria-label="Choose a picture" ref={picker} accept="image/*" disabled={busy}
      onChange={(e)=>{choose(e.target.files?.[0]);e.target.value='';}}/>
    {!file?<section className="it-drop">
      <div className="it-art" aria-hidden="true"><ImageIcon size={44}/></div>
      <h2>Turn a picture of words into text you can copy</h2>
      <p>A photo, a screenshot or a scan is read here in this tab. Nothing is uploaded and no account is needed.</p>
      <button className="it-cta" disabled={busy} onClick={()=>picker.current?.click()}><FileUp size={20}/>Choose picture</button>
    </section>:<div className="it-workspace">
      <section className="it-card">
        <div className="it-file"><strong title={file.name}>{file.name}</strong>
          <button disabled={busy} onClick={()=>{setFile(undefined);setText('');setStatus('');setError('');if(preview)URL.revokeObjectURL(preview);setPreview('');}}>Change picture</button></div>
        {preview&&<img className="it-preview" src={preview} alt={'The picture you chose: '+file.name}/>}
        <label className="it-field"><span>Language in the picture</span>
          <select value={language} onChange={(e)=>setLanguage(e.target.value)} disabled={busy}>
            {LANGUAGES.map(([code,name])=><option key={code} value={code}>{name}</option>)}
          </select>
        </label>
        <div className="it-controls">
          <button className="it-cta" onClick={()=>void read()} disabled={busy}>{busy?'Reading…':'Read the text'}</button>
        </div>
        {text&&<>
          <label className="it-field"><span>Text found, ready to fix or copy</span>
            <textarea className="it-text" value={text} spellCheck={false} rows={Math.min(18,Math.max(6,counts.lines+1))}
              onChange={(e)=>{setText(e.target.value);setCopied(false);}} aria-label="Text found in the picture"/>
          </label>
          <p className="it-count">{counts.words.toLocaleString()} words · {counts.lines.toLocaleString()} lines · {counts.characters.toLocaleString()} characters</p>
          <div className="it-controls">
            <button onClick={()=>void copy()} disabled={!text}><Copy size={16}/>{copied?'Copied':'Copy text'}</button>
            <button onClick={download} disabled={!text}><Download size={16}/>Download .txt</button>
          </div>
        </>}
      </section>
      <aside className="it-note">
        <h2>What to expect</h2>
        <ul>
          <li>The picture is opened and read in this tab by an engine on your device. It is never uploaded, and no account is needed.</li>
          <li>Printed text in a straight, well-lit picture reads well. Handwriting, curved pages, low light and small type are where it goes wrong.</li>
          <li>Check names, numbers and dates against the picture before you send the text anywhere.</li>
          <li>Only the eight languages listed are on this site. Anything else needs a different tool.</li>
        </ul>
      </aside>
    </div>}
    <div className="it-status" role="status">{status}</div>
    {error&&<p className="it-error" role="alert">{error}</p>}
    <footer><p><ShieldCheck size={19}/> Read on this device. The picture never leaves it.</p></footer>
  </main>;
}
