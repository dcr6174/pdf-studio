'use client';
import {useEffect,useRef,useState} from 'react';
import {markdownPngGuides} from '@/lib/markdown-png-guides';
import {encodeMarkdownPng,maxMarkdownLength,pngFonts,pngThemes,renderMarkdownPng,type PngOptions} from '@/lib/markdown-png';

export function MarkdownPngWorkspace(){
 const [source,setSource]=useState('');
 const [opts,setOpts]=useState<PngOptions>({width:640,theme:'paper',font:'sans'});
 const [artifact,setArtifact]=useState<{url:string;width:number;height:number}>();
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const revise=useRef(0);
 const currentUrl=useRef<string|undefined>(undefined);
 useEffect(()=>()=>{++revise.current;if(currentUrl.current)URL.revokeObjectURL(currentUrl.current);},[]);
 function clear(){
  ++revise.current;setError('');setArtifact(undefined);
  if(currentUrl.current){URL.revokeObjectURL(currentUrl.current);currentUrl.current=undefined;}
 }
 async function make(){
  clear();const revision=revise.current;setBusy(true);
  const canvas=document.createElement('canvas');
  try{
   const dimensions=renderMarkdownPng(canvas,source,opts),blob=await encodeMarkdownPng(canvas);
   if(revision!==revise.current)return;
   currentUrl.current=URL.createObjectURL(blob);
   setArtifact({url:currentUrl.current,...dimensions});
  }catch(e){if(revision===revise.current)setError(e instanceof Error?e.message:'Could not make the PNG.');}
  finally{canvas.width=1;canvas.height=1;setBusy(false);}
 }
 return <div className="mdpng-layout">
  <section className="mdpng-card mdpng-editor" aria-label="Image settings">
   <label htmlFor="mdpng-source">Markdown</label>
   <textarea id="mdpng-source" aria-describedby="mdpng-help" spellCheck={false} placeholder="# My note" value={source} onChange={e=>{clear();setSource(e.target.value);}} />
   <small id="mdpng-help">{source.length.toLocaleString()} / {maxMarkdownLength.toLocaleString()} characters. Paste text only.</small>
   <div className="mdpng-actions">{markdownPngGuides.map((sample,i)=><button key={sample.slug} type="button" onClick={()=>{clear();setSource(sample.source);setOpts({width:sample.width,theme:sample.theme,font:sample.font});}}>Try {i===0?'release note':'code snippet'}</button>)}</div>
   <div className="mdpng-settings">
    <label>Width<select value={opts.width} onChange={e=>{clear();setOpts({...opts,width:Number(e.target.value)});}}>{[640,960,1280].map(x=><option key={x} value={x}>{x} px</option>)}</select></label>
    <label>Theme<select value={opts.theme} onChange={e=>{clear();setOpts({...opts,theme:e.target.value as PngOptions['theme']});}}>{Object.keys(pngThemes).map(x=><option key={x}>{x}</option>)}</select></label>
    <label>Font<select value={opts.font} onChange={e=>{clear();setOpts({...opts,font:e.target.value as PngOptions['font']});}}>{Object.keys(pngFonts).map(x=><option key={x}>{x}</option>)}</select></label>
   </div>
   <button className="mdpng-primary" type="button" disabled={busy} onClick={make}>{busy?'Making image…':'Make PNG'}</button>
   {error&&<p className="mdpng-error" role="alert">{error}</p>}
  </section>
  <section className="mdpng-card mdpng-preview" aria-labelledby="mdpng-preview">
   <h2 id="mdpng-preview">Image preview</h2>
   <div aria-live="polite">{artifact?<p>{artifact.width} × {artifact.height} px</p>:<p>Your PNG will appear here.</p>}</div>
   {artifact&&<><div className="mdpng-image">
    {/* eslint-disable-next-line @next/next/no-img-element -- The preview is a browser-local blob, not a remotely optimizable image. */}
    <img alt="Rendered Markdown card" src={artifact.url} width={artifact.width} height={artifact.height}/>
   </div><a className="mdpng-primary" href={artifact.url} download="pdf-studio-markdown-card.png">Download PNG</a></>}
  </section>
 </div>;
}
