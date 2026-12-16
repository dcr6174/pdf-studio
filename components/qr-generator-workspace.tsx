'use client';

import {UtilityExample} from '@/components/utility-example';
import {StudioGlyph} from '@/components/studio-glyph';
import {useState} from 'react';
import Link from '@/components/browser-link';
import {Download, LockKeyhole, QrCode} from 'lucide-react';
import {makeQr,qrPayload,qrSvg,qrPath,QR_MARGIN,type QrMode,type QrValues} from '@/lib/qr-generate';
import {qrGenerator,qrGeneratorGuides} from '@/lib/qr-generator-info';
import './qr-generator.css';

const modes:Record<QrMode,string>={link:'Web link',text:'Text',wifi:'Wi-Fi',contact:'Contact'};
const defaults:QrValues={security:'WPA'};
function download(blob:Blob,ext:string){
 const url=URL.createObjectURL(blob), a=document.createElement('a');
 a.href=url;a.download='pdf-studio-qr-code.'+ext;a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function QrGeneratorWorkspace(){
 const [mode,setMode]=useState<QrMode>('link'),[values,setValues]=useState<QrValues>(defaults),[grid,setGrid]=useState<boolean[][]|null>(null),[error,setError]=useState('');
 function edit(key:string,s:string){setGrid(null);setError('');setValues(v=>({...v,[key]:s}));}
 function generate(){try{setGrid(makeQr(qrPayload(mode,values)));setError('');}catch(e){setGrid(null);setError(e instanceof Error?e.message:'The code could not be created. Try a shorter value.');}}
 function exportPng(){
  if(!grid)return;
  const scale=Math.max(8,Math.ceil(700/(grid.length+QR_MARGIN*2))),canvas=document.createElement('canvas');
  canvas.width=canvas.height=(grid.length+QR_MARGIN*2)*scale;
  const ctx=canvas.getContext('2d');
  if(!ctx){setError('PNG export is unavailable. Try SVG.');return;}
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle='#111827';
  for(const [y,row] of grid.entries())for(const [x,on] of row.entries())if(on)ctx.fillRect((x+QR_MARGIN)*scale,(y+QR_MARGIN)*scale,scale,scale);
  canvas.toBlob(blob=>{if(blob)download(blob,'png');else setError('PNG export failed. Try SVG.');},'image/png');
 }
 function input(key:string,label:string,type='text',maxLength=420){
  return <label>{label}<input name={key} type={type} value={values[key]??''} maxLength={maxLength} onChange={e=>edit(key,e.target.value)} autoComplete="off"/></label>;
 }
 const size=(grid?.length??0)+QR_MARGIN*2;
 return <main className="qrg-page">
  <Link className="audio-back" href="/utilities">Back to utilities</Link>
  <header className="audio-heading"><div><p className="audio-eyebrow">PDF STUDIO / UTILITIES</p><StudioGlyph id={qrGenerator.slug} category="utilities" size={46}/><h1>{qrGenerator.title}</h1><p>{qrGenerator.description}</p></div><span className="audio-local"><LockKeyhole size={16} aria-hidden="true"/> On your device</span></header>
  <div className="audio-grid">
   <form className="audio-panel" onSubmit={e=>{e.preventDefault();generate();}}><h2>1. Enter your information</h2>
    <div className="audio-fields"><label>QR code type<select value={mode} onChange={e=>{setMode(e.target.value as QrMode);setGrid(null);setError('');setValues(defaults);}}>{Object.entries(modes).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
     {mode==='link'&&input('link','Web address','url')}
     {mode==='text'&&<label>Text to encode<textarea value={values.text??''} maxLength={420} onChange={e=>edit('text',e.target.value)}/></label>}
     {mode==='wifi'&&<>{input('ssid','Network name','text',32)}<label>Security<select value={values.security} onChange={e=>edit('security',e.target.value)}><option value="WPA">WPA / WPA2</option><option value="nopass">No password</option></select></label>{values.security==='WPA'&&input('password','Wi-Fi password','password',64)}<label>Network visibility<select value={values.hidden??'no'} onChange={e=>edit('hidden',e.target.value)}><option value="no">Visible network</option><option value="yes">Hidden network</option></select></label><p>Anyone who scans a Wi-Fi code may be able to read the credentials.</p></>}
     {mode==='contact'&&<>{input('given','Given name','text',80)}{input('family','Family name','text',80)}{input('phone','Phone (optional)','tel',35)}{input('email','Email (optional)','email',120)}</>}
    </div>
    <button className="audio-primary" type="submit"><QrCode size={18} aria-hidden="true"/> Generate QR code</button>
    {error&&<p className="audio-error" role="alert">{error}</p>}
   </form>
   <section className="audio-panel"><h2>2. Preview and download</h2>
    {grid?<><svg className="qr-generated" role="img" aria-label="Generated QR code preview" viewBox={'0 0 '+size+' '+size} shapeRendering="crispEdges"><rect width={size} height={size} fill="#fff"/><path fill="#111827" d={qrPath(grid)}/></svg><div className="audio-actions"><button type="button" onClick={exportPng}><Download size={16} aria-hidden="true"/> Download PNG</button><button type="button" onClick={()=>download(new Blob([qrSvg(grid)],{type:'image/svg+xml'}),'svg')}><Download size={16} aria-hidden="true"/> Download SVG</button></div></>:<p>Your QR code appears here after you generate it.</p>}
    <p>Keep the white border and scan the result before sharing. Inputs are not uploaded.</p>
   </section>
  </div>
  <section aria-label="QR generator guides"><h2>Worked guides</h2>{qrGeneratorGuides.map(g=><UtilityExample key={g.slug} guide={g}/>)}<p><Link className="audio-back" href="/utilities/qr-code-checker">Check a code before you share it</Link></p>
   <p><Link className="audio-back" href="/utilities/bulk-qr-codes">Make a code for every line in a list</Link></p>
   <p><Link className="audio-back" href="/utilities/qr-scanner">Read a QR code instead</Link></p></section>
 </main>;
}
