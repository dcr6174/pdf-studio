'use client';
import {StudioGlyph} from './studio-glyph';
import {useEffect,useId,useRef,useState,type FormEvent} from 'react';
import {contrastB32,polygonB32,polygonSample,timelineAtB32,timelineB32,timelineSample,transformB32} from '@/lib/practical-b32';
import './practical-b31.css';
import './practical-b32.css';
type Data={text:string;duration:string;foreground:string;backdrop:string;second:string};
type Result={kind:'timeline';data:ReturnType<typeof timelineB32>}|{kind:'polygon';data:ReturnType<typeof polygonB32>}|{kind:'contrast';data:ReturnType<typeof contrastB32>};
const initial:Data={text:'',duration:'1000',foreground:'',backdrop:'',second:''};
const interp=(s:string)=>s.split('/').map(Number).reduce((a,b)=>a/b);
function PolygonPreview({poly}:{poly:ReturnType<typeof polygonB32>}){
 const xs=poly.points.map(([x])=>x),ys=poly.points.map(([,y])=>y),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
 const scale=Math.min(288/Math.max(1,maxX-minX),132/Math.max(1,maxY-minY));
 const coords=(x:number,y:number)=>[160+(x-(maxX+minX)/2)*scale,80-(y-(maxY+minY)/2)*scale];
 const [cx,cy]=coords(interp(poly.centroid[0]),interp(poly.centroid[1]));
 return <svg viewBox="0 0 320 160" className="p32-diagram" role="img" aria-label="Approximate polygon outline with centroid marked"><polygon points={poly.points.map(p=>coords(...p).join(',')).join(' ')}/><circle cx={cx} cy={cy} r="4"/></svg>;
}
export function PracticalB32Workspace({slug,title,description}:{slug:string;title:string;description:string}){
 const kind=slug==='css-keyframe-timeline'?'timeline':slug==='coordinate-polygon-measurements'?'polygon':'contrast';
 const [fields,setFields]=useState(initial),[result,setResult]=useState<Result|null>(null),[error,setError]=useState(''),[position,setPosition]=useState(0),[motion,setMotion]=useState(false),[playStatus,setPlayStatus]=useState('');
 const id=useId(),preview=useRef<HTMLSpanElement>(null),animation=useRef<Animation|null>(null);
 useEffect(()=>{
  const query=matchMedia('(prefers-reduced-motion: reduce)');
  function update(){setMotion(!query.matches);if(query.matches)animation.current?.cancel();}
  update();query.addEventListener('change',update);return ()=>{query.removeEventListener('change',update);animation.current?.cancel();};
 },[]);
 function stop(){animation.current?.cancel();animation.current=null;setPlayStatus('');}
 function calculate(d:Data){
  stop();setPosition(0);
  try{
   setResult(kind==='timeline'?{kind,data:timelineB32(d.text,d.duration)}:kind==='polygon'?{kind,data:polygonB32(d.text)}:{kind,data:contrastB32(d.foreground,d.backdrop,d.second)});
   setError('');
  }catch(e){setResult(null);setError(e instanceof Error?e.message:'Check the values and try again.');}
 }
 function play(){
  if(result?.kind!=='timeline'||!preview.current||!motion)return;
  stop();
  const running=preview.current.animate(result.data.stops.map(s=>({offset:s.percent/100,opacity:s.opacity,transform:transformB32(s.x,s.scale)})),{duration:result.data.duration,easing:'linear'});
  animation.current=running;setPlayStatus('Playing preview.');
  running.onfinish=()=>{if(animation.current===running){animation.current=null;setPosition(100);setPlayStatus('Playback finished.');}};
 }
 function edit(key:keyof Data,value:string){stop();setFields(f=>({...f,[key]:value}));setResult(null);setError('');}
 function sample(){
  const d={...initial,...(kind==='timeline'?{text:timelineSample}:kind==='polygon'?{text:polygonSample}:{foreground:'#00000055',backdrop:'#ffffff'})};
  setFields(d);calculate(d);
 }
 function submit(e:FormEvent){e.preventDefault();calculate(fields);}
 function download(){
  if(!result)return;const css=result.kind==='timeline',data=result.kind==='timeline'?result.data.css:JSON.stringify(result.data,null,2)+'\n';
  const href=URL.createObjectURL(new Blob([data],{type:css?'text/css':'application/json'})),a=document.createElement('a');
  a.href=href;a.download='pdf-studio-'+slug+(css?'.css':'.json');a.click();setTimeout(()=>URL.revokeObjectURL(href),1000);
 }
 const state=result?.kind==='timeline'?timelineAtB32(result.data.stops,position):null;
 function input(k:keyof Data,name:string,length:number){return <label htmlFor={id+k}>{name}<input id={id+k} aria-label={name} type="text" maxLength={length} spellCheck={false} autoComplete="off" value={fields[k]} onChange={e=>edit(k,e.target.value)}/></label>;}
 return <section className="everyday-shell practical-b31 practical-b32">
  <header><h1><StudioGlyph id={slug} size={38}/>{title}</h1><p>{description}</p><p>Runs on this device. Your entries are not uploaded.</p></header>
  <form onSubmit={submit}>
   {kind!=='contrast'&&<label htmlFor={id+'text'}>{kind==='timeline'?'Keyframe rows':'Polygon vertices'}<textarea id={id+'text'} aria-label={kind==='timeline'?'Keyframe rows':'Polygon vertices'} rows={6} maxLength={4096} spellCheck={false} value={fields.text} onChange={e=>edit('text',e.target.value)}/></label>}
   <div className="p31-fields">{kind==='timeline'?input('duration','Duration (ms)',8):kind==='contrast'?<>{input('foreground','Foreground (#RRGGBBAA)',9)}{input('backdrop','First backdrop (#RRGGBB)',7)}{input('second','Second backdrop (optional)',7)}</>:null}</div>
   <p>{kind==='timeline'?'Enter 2 to 12 rows: percent, opacity, horizontal pixels, scale. Start at 0 and end at 100. Opacity 0–1, horizontal offsets −160 to 160 px, scale 0.25–2, duration 250–10,000 ms. The preview starts still.':kind==='polygon'?'Enter 3 to 64 rows in boundary order as x, y integer pairs. The polygon closes automatically. Edges cannot cross or touch nonadjacent edges. Area and centroid are exact; perimeter and the diagram are approximate.':'Use one translucent sRGB text color against one or two opaque backdrops. The ratio uses the nearest 8-bit composite color. This does not account for gradients, anti-aliasing or page accessibility.'}</p>
   <div className="p31-actions"><button type="submit">{kind==='timeline'?'Build timeline':kind==='polygon'?'Measure polygon':'Check contrast'}</button><button type="button" onClick={sample}>Try sample</button><button type="button" onClick={()=>{stop();setFields(initial);setError('');setResult(null);setPosition(0);}}>Clear</button></div>
   {error&&<p role="alert">{error}</p>}
  </form>
  {result&&<section className="p31-result" aria-label="Results"><h2>Result</h2>
   {result.kind==='timeline'&&state&&<>
    <label htmlFor={id+'position'}>Preview position (%)<input id={id+'position'} type="range" min="0" max="100" step="1" value={position} onChange={e=>{stop();setPosition(Number(e.target.value));}}/></label>
    <p role="status">{position}%: opacity {state.opacity}, horizontal position {state.x}px, scale {state.scale}.</p>
    <div className="p32-stage" aria-label="Animation preview"><span aria-hidden="true" ref={preview} style={{opacity:state.opacity,transform:transformB32(state.x,state.scale)}}>Preview tile</span></div>
    <div className="p31-actions"><button type="button" onClick={play} disabled={!motion}>Play preview</button><button type="button" onClick={stop}>Stop preview</button></div>
    {!motion&&<p>Motion playback is disabled. You can still move the preview slider.</p>}{playStatus&&<p role="status">{playStatus}</p>}
    <label htmlFor={id+'css'}>Generated CSS<textarea id={id+'css'} aria-label="Generated CSS" readOnly rows={8} value={result.data.css}/></label>
   </>}
   {result.kind==='polygon'&&<><p role="status">Area: {result.data.area} square units. Centroid: ({result.data.centroid.join(', ')}). Perimeter: approximately {result.data.perimeter} units.</p><PolygonPreview poly={result.data}/></>}
   {result.kind==='contrast'&&<ul className="p32-swatches">{result.data.map((r,i)=><li key={i}><span style={{backgroundColor:r.backdrop,color:r.composite}} aria-hidden="true">Example text</span><p>Backdrop {r.backdrop}; composite {r.composite}; <strong>{r.ratio.toFixed(2)}:1</strong>.</p></li>)}</ul>}
   <button type="button" onClick={download}>{result.kind==='timeline'?'Download CSS':'Download JSON'}</button>
  </section>}
 </section>;
}
