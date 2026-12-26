'use client';

import {useState} from 'react';
import {ArrowLeft,Copy,FileUp,ShieldCheck} from 'lucide-react';
import {ALGORITHMS,digestFileName,digestText,fileSize,toHex,type Algorithm} from '@/lib/hash-text';
import Link from './browser-link';
import './hash-text.css';

export function HashText(){
  const [text,setText]=useState('');
  const [algorithm,setAlgorithm]=useState<Algorithm>('SHA-256');
  const [file,setFile]=useState<File>();
  const [digest,setDigest]=useState('');
  const [status,setStatus]=useState('');
  const [copied,setCopied]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');

  async function hashBytes(bytes:BufferSource,label?:string){
    setBusy(true);setError('');setCopied(false);setDigest('');setStatus('Hashing…');
    try{
      const buffer=await crypto.subtle.digest(algorithm,bytes);
      setDigest(toHex(buffer));
      setStatus((label?label+' · ':'')+algorithm+' · '+(buffer.byteLength*8)+' bit');
    }catch(e){
      setStatus('');
      setError(e instanceof Error?e.message:'This browser refused the digest. Try another algorithm.');
    }finally{
      setBusy(false);
    }
  }

  async function hashText(){
    if(!text)return;
    await hashBytes(new TextEncoder().encode(text));
  }

  async function hashFile(next?:File){
    if(!next)return;
    setFile(next);setDigest('');setCopied(false);
    await hashBytes(new Uint8Array(await next.arrayBuffer()),next.name+' · '+fileSize(next.size));
  }

  async function copy(){
    if(!digest)return;
    try{await navigator.clipboard.writeText(digestText(algorithm,digest,file?.name));setCopied(true);}catch{setCopied(false);}
  }

  function download(){
    if(!digest||!file)return;
    const blob=new Blob([digestText(algorithm,digest,file.name)+'\n'],{type:'text/plain;charset=utf-8'});
    const url=URL.createObjectURL(blob);
    const anchor=document.createElement('a');
    anchor.href=url;anchor.download=digestFileName(file.name,algorithm);
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return <main className="hs-main">
    <nav><Link href="/tools"><ArrowLeft size={16}/> PDF tools</Link></nav>
    <section className="hs-card">
      <fieldset className="hs-modes"><legend>Algorithm</legend>
        {ALGORITHMS.map((name)=><button key={name} type="button" aria-pressed={algorithm===name}
          onClick={()=>{setAlgorithm(name);setDigest('');setStatus('');setCopied(false);}}>{name}</button>)}
      </fieldset>
      <label className="hs-field"><span>Text</span>
        <textarea value={text} rows={4} placeholder="Paste the text to hash" onChange={(e)=>{setText(e.target.value);setDigest('');}} aria-label="Text to hash"/>
      </label>
      <div className="hs-actions">
        <button className="hs-cta" onClick={()=>void hashText()} disabled={!text||busy}>Hash the text</button>
        <input hidden type="file" aria-label="Choose a file to hash" id="hs-file" disabled={busy}
          onChange={(e)=>{const next=e.target.files?.[0];e.target.value='';void hashFile(next);}}/>
        <button onClick={()=>document.getElementById('hs-file')?.click()} disabled={busy}><FileUp size={18}/>Choose a file</button>
      </div>
      {file&&<p className="hs-file">{file.name} · {fileSize(file.size)}</p>}
      <label className="hs-field"><span>Digest</span>
        <output className="hs-digest" aria-live="polite">{digest||'The hash appears here.'}</output>
      </label>
      <div className="hs-actions">
        <button className="hs-cta" onClick={()=>void copy()} disabled={!digest}><Copy size={18}/>{copied?'Copied':'Copy digest'}</button>
        {file&&<button onClick={download} disabled={!digest}>Download .txt</button>}
      </div>
      <p className="hs-status" role="status">{status}</p>
      {error&&<p className="hs-error" role="alert">{error}</p>}
    </section>
    <aside className="hs-note">
      <h2>What to expect</h2>
      <ul>
        <li>Four digests are offered: SHA-256, SHA-512, SHA-384 and SHA-1. MD5 is not offered, because browsers no longer provide it and a hand-written one is not worth the risk on a page people use to check a download.</li>
        <li>The hash is computed in this tab. The text or file is never uploaded, which is why a large file takes as long as the device needs.</li>
        <li>Comparing two hashes only works if both were made with the same algorithm. Change the algorithm above and the digest starts again.</li>
        <li>A digest proves the bytes did not change. It says nothing about whether the file is safe.</li>
      </ul>
    </aside>
    <footer><p><ShieldCheck size={19}/> Hashed on this device. Nothing is uploaded.</p></footer>
  </main>;
}
