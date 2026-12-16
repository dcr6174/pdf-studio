'use client';
import {useState} from 'react';
import Link from '@/components/browser-link';
import {formats,HEIGHT,linearBarcodePng,linearBarcodeSvg,makeBarcode,MODULES,type BarcodeFormat} from '@/lib/linear-barcode';

export function LinearBarcodeWorkspace(){
 const [format,setFormat]=useState<BarcodeFormat>('ean13');
 const [value,setValue]=useState('');
 const [error,setError]=useState('');
 const [busy,setBusy]=useState(false);
 let result:ReturnType<typeof makeBarcode>|null=null,validation='';
 if(value.trim()){
  try{result=makeBarcode(format,value);}
  catch(cause){validation=cause instanceof Error?cause.message:'Check the barcode number.';}
 }
 async function save(kind:'svg'|'png'){
  if(!result||busy)return;
  setBusy(true);setError('');
  try{
   const blob=kind==='svg'?new Blob([linearBarcodeSvg(result)],{type:'image/svg+xml;charset=utf-8'}):await linearBarcodePng(result);
   const name='pdf-studio-'+format+'-barcode.'+kind;
   const url=URL.createObjectURL(blob);
   Object.assign(document.createElement('a'),{href:url,download:name}).click();
   setTimeout(()=>URL.revokeObjectURL(url),60_000);
  }catch(cause){setError(cause instanceof Error?cause.message:'The barcode could not be downloaded.');}
  finally{setBusy(false);}
 }
 return <div className="linbar-grid">
  <section className="linbar-card" aria-labelledby="linbar-input">
   <h2 id="linbar-input">1. Choose a format and number</h2>
   <label htmlFor="linbar-format">Format</label><select id="linbar-format" value={format} onChange={event=>{setFormat(event.target.value as BarcodeFormat);setValue('');setError('');}}>
    {Object.entries(formats).map(([key,profile])=><option key={key} value={key}>{profile.name}</option>)}
   </select>
   <label>Barcode digits<input value={value} inputMode="numeric" autoComplete="off" spellCheck={false} maxLength={40} aria-describedby="linbar-hint"
    onChange={event=>{setValue(event.target.value);setError('');}}/></label>
   <p id="linbar-hint">Enter {formats[format].length-1} digits to calculate the last digit, or {formats[format].length} to verify it. Keep any leading zeroes.</p>
   <button type="button" onClick={()=>{setValue(formats[format].sample);setError('');}}>Try {formats[format].name} sample</button>
   {validation&&<p role="alert">{validation}</p>}
  </section>
  <section className="linbar-card" aria-labelledby="linbar-output">
   <h2 id="linbar-output">2. Preview and download</h2>
   {error&&<p role="alert">{error}</p>}
   {result?<>
    <p className="linbar-result" aria-live="polite">{result.digits} · Check digit {result.autoCompleted?'calculated':'verified'}</p>
    <div className="linbar-paper"><svg viewBox={`0 0 ${MODULES} ${HEIGHT}`} role="img" aria-label={formats[format].name+' barcode '+result.digits}>
     <rect width={MODULES} height={HEIGHT} fill="#fff"/>
     <g fill="#000" shapeRendering="crispEdges">{result.bars.map(bar=><rect key={bar.x} x={bar.x} y={bar.y} width={1} height={bar.height}/>)}</g>
     <g fill="#000" textAnchor="middle" fontFamily="monospace" fontSize="7">{result.text.map(({x,y,digit})=><text key={x} x={x} y={y}>{digit}</text>)}</g>
    </svg></div>
    <div className="linbar-actions"><button type="button" className="linbar-primary" disabled={busy} onClick={()=>void save('svg')}>Download SVG</button>
     <button type="button" disabled={busy} onClick={()=>void save('png')}>Download PNG</button></div>
   </>:<p>Enter a valid number or load a sample to see the barcode.</p>}
   <p>Use a number already assigned to your product. Test your printed artwork: a correct check digit does not certify print quality or retailer acceptance.</p>
   <p><Link className="audio-back" href="/utilities/barcode-with-text">Add a product name under the barcode</Link></p>
  </section>
 </div>;
}
