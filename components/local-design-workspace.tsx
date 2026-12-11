'use client';
import {useEffect,useRef,useState} from 'react';
import {inspectFont,inspectSvg,pairingCss,stacks,type Stack} from '@/lib/local-design';

function downloadText(body:string,file:string,type:string){
 const url=URL.createObjectURL(new Blob([body],{type})),a=document.createElement('a');
 a.href=url;a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function FontPairing(){
 const [heading,setHeading]=useState<Stack>('serif'),[body,setBody]=useState<Stack>('sans'),[bodyPx,setBodyPx]=useState(18),
  [ratio,setRatio]=useState(1.75),[leading,setLeading]=useState(1.65),[title,setTitle]=useState('Weekend reading'),
  [paragraph,setParagraph]=useState('A little space between lines makes a long introduction easier to read.');
 const result=pairingCss(heading,body,bodyPx,ratio,leading);
 const entries=Object.entries(stacks);
 return <div className="local-design-grid">
  <section className="omr-card">
   <h2>1. Set your typography</h2>
   <div className="local-design-fields">
    <label><span>Heading font</span><select value={heading} onChange={e=>setHeading(e.target.value as Stack)}>{entries.map(([k,v])=><option value={k} key={k}>{v}</option>)}</select></label>
    <label><span>Body font</span><select value={body} onChange={e=>setBody(e.target.value as Stack)}>{entries.map(([k,v])=><option value={k} key={k}>{v}</option>)}</select></label>
    <label><span>Body size</span><select value={bodyPx} onChange={e=>setBodyPx(Number(e.target.value))}>{Array.from({length:17},(_,i)=>i+12).map(n=><option key={n} value={n}>{n} px</option>)}</select></label>
    <label><span>Heading scale</span><select value={ratio} onChange={e=>setRatio(Number(e.target.value))}>{[1.25,1.5,1.75,2,2.5].map(n=><option key={n} value={n}>{n}×</option>)}</select></label>
    <label><span>Body line spacing</span><select value={leading} onChange={e=>setLeading(Number(e.target.value))}>{[1.35,1.5,1.65,1.8].map(n=><option key={n}>{n}</option>)}</select></label>
   </div>
   <label>Heading text<input maxLength={160} value={title} onChange={e=>setTitle(e.target.value)}/></label>
   <label>Body text<textarea maxLength={1200} rows={4} value={paragraph} onChange={e=>setParagraph(e.target.value)}/></label>
  </section>
  <section className="omr-card">
   <h2>2. Read the specimen</h2>
   <p><strong>{result.headingPx} px</strong> heading · <strong>{bodyPx} px</strong> body · <strong>{leading}</strong> line height</p>
   <div className="local-design-specimen">
    <p data-specimen="heading" style={{fontFamily:result.heading,fontSize:result.headingPx,fontWeight:700,lineHeight:1.15}}>{title}</p>
    <p data-specimen="body" style={{fontFamily:result.body,fontSize:bodyPx,lineHeight:leading}}>{paragraph}</p>
   </div>
   <button className="omr-primary" type="button" onClick={()=>downloadText(result.css,'pdf-studio-font-pairing.css','text/css')}>Download CSS</button>
   <p>Uses fonts already on your device. The CSS includes the font stacks and sizes, not the specimen text.</p>
  </section>
 </div>;
}
function LocalDesignFile({kind}:{kind:'font'|'svg'}){
 const font=kind==='font', [file,setFile]=useState<File|null>(null),[result,setResult]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const request=useRef(0);
 useEffect(()=>()=>{request.current++;},[]);
 function select(file:File|null){request.current++;setBusy(false);setFile(file);setResult('');setError('');}
 async function run(){
  if(!file||busy)return;
  setResult('');setError('');setBusy(true);
  const id=++request.current;
  try{
   if(file.size> (font?8*1024*1024:524288))throw Error(font?'Choose a font up to 8 MiB.':'Choose an SVG up to 512 KiB.');
   const content=await file.arrayBuffer(),bytes=new Uint8Array(content);
   const report=font?inspectFont(bytes):inspectSvg(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
   if(id===request.current)setResult(JSON.stringify(report,null,2)+'\n');
  }catch(err){if(id===request.current)setError(err instanceof Error?err.message:'Could not read this file.');}
  finally{if(id===request.current)setBusy(false);}
 }
 return <div className="local-design-grid">
  <form className="omr-card" onSubmit={e=>{e.preventDefault();void run();}}>
   <h2>1. Choose a file</h2>
   <label>{font?'TTF or OTF file':'SVG file'}<input type="file" accept={font?'.ttf,.otf,font/ttf,font/otf':'.svg,.txt,image/svg+xml,text/plain'} onChange={e=>select(e.target.files?.[0]??null)}/></label>
   <p>{font?'One conventional TTF or OTF, up to 8 MiB. No WOFF, collections or font loading.':'One UTF-8 SVG (or SVG source in a text file), up to 512 KiB. No rendering, script execution or reference fetching.'}</p>
   <button className="omr-primary" type="submit" disabled={!file||busy}>{busy?'Reading…':font?'Inspect font':'Inspect SVG'}</button>
   {!!error&&<p role="alert">{error}</p>}
  </form>
  <section className="omr-card">
   <h2>2. Read the report</h2>
   <label>Report<textarea readOnly rows={12} value={result} placeholder="Your report will appear here."/></label>
   <p role="status">{result?'Report ready.':''}</p>
   <button type="button" disabled={!result} onClick={()=>downloadText(result,'pdf-studio-'+(font?'font-metadata':'svg-structure')+'.json','application/json')}>Download JSON report</button>
   <p>{font?'A glyph count does not establish language coverage. Names may be missing or differ from labels in font apps. This report does not validate or install the font.':'This reports selected structural indicators only. It does not sanitize, render or certify an SVG as safe.'}</p>
  </section>
 </div>;
}
export function LocalDesignWorkspace({kind}:{kind:'pairing'|'font'|'svg'}){
 return kind==='pairing'?<FontPairing/>:<LocalDesignFile kind={kind}/>;
}
